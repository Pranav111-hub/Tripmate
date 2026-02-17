package com.tripmate.service;

import com.tripmate.dto.TripDTO;
import com.tripmate.entity.*;
import com.tripmate.exception.DateConflictException;
import com.tripmate.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class TripService {

    @Autowired
    private TripRepository tripRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private LocationRepository locationRepository;

    @Autowired
    private UserViolationRepository violationRepository;

    @Autowired
    private TripRequestRepository tripRequestRepository;

    @Autowired
    private TripParticipantRepository tripParticipantRepository;

    @Autowired
    private InvoiceSplitRepository invoiceSplitRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private ReviewRepository reviewRepository;

    @Autowired
    private EmailService emailService;

    @Transactional
    public Trip createTrip(TripDTO tripDTO, Long organizerId) {
        User organizer = userRepository.findById(organizerId)
                .orElseThrow(() -> new RuntimeException("Organizer not found"));

        // Overlap Check
        if (tripDTO.getEndDate().isBefore(tripDTO.getStartDate())) {
            throw new RuntimeException("End date must be after start date");
        }

        if (tripDTO.getStartDate().isBefore(java.time.LocalDate.now())) {
            throw new RuntimeException("Trip start date cannot be in the past.");
        }

        if (tripDTO.getBudget() < 1000) {
            throw new RuntimeException("Budget must be at least 1000.");
        }

        if (tripDTO.getRequiredPersons() < 1) {
            throw new RuntimeException("Required persons must be at least 1.");
        }

        List<Trip> conflicts = tripRepository.findOverlappingTrips(organizerId, tripDTO.getStartDate(),
                tripDTO.getEndDate());
        if (!conflicts.isEmpty()) {
            recordViolation(organizer);
            throw new DateConflictException(
                    "Trip cannot be organized for the selected dates. You already have an active trip scheduled.");
        }

        Location location = locationRepository.findById(tripDTO.getLocationId())
                .orElseThrow(() -> new RuntimeException("Location not found"));

        Trip trip = new Trip();
        trip.setOrganizer(organizer);
        trip.setLocation(location);
        trip.setStartDate(tripDTO.getStartDate());
        trip.setEndDate(tripDTO.getEndDate());
        trip.setBudget(tripDTO.getBudget());
        trip.setRequiredPersons(tripDTO.getRequiredPersons());
        trip.setStatus(Trip.TripStatus.CREATED);
        trip.setCreatedAt(java.time.LocalDateTime.now());

        return tripRepository.save(trip);
    }

    private void recordViolation(User user) {
        UserViolation violation = violationRepository
                .findByUserIdAndViolationType(user.getId(), UserViolation.ViolationType.DATE_CONFLICT)
                .orElse(new UserViolation(null, user, UserViolation.ViolationType.DATE_CONFLICT, 0,
                        java.time.LocalDateTime.now()));

        violation.setCount(violation.getCount() + 1);
        violation.setLastAttempt(java.time.LocalDateTime.now());
        violationRepository.save(violation);

        if (violation.getCount() >= 3) {
            user.setBlocked(true);
            userRepository.save(user); // Auto block
            throw new RuntimeException("Account blocked due to repeated violations.");
        }
    }

    private void checkAndAutoComplete(Trip trip) {
        if (trip.getStatus() == Trip.TripStatus.TRIP_ORGANIZED && trip.getBookingsFinalizedAt() != null) {
            java.time.LocalDateTime cutoff = trip.getBookingsFinalizedAt().plusMinutes(2);
            if (java.time.LocalDateTime.now().isAfter(cutoff)) {
                trip.setStatus(Trip.TripStatus.COMPLETED);
                tripRepository.save(trip);
            }
        }
    }

    public List<Trip> getAllTrips() {
        List<Trip> trips = tripRepository.findAll();
        trips.forEach(t -> {
            checkAndAutoComplete(t); // Lazy update
            t.setParticipantCount(tripParticipantRepository.findByTripId(t.getId()).size());
            // Check for payments to set refund flag
            if (!paymentRepository.findByTripId(t.getId()).isEmpty()) {
                t.setRefundInitiated(true);
            }
        });
        return trips;
    }

    public Trip getTripById(Long tripId) {
        Trip trip = tripRepository.findById(tripId).orElseThrow(() -> new RuntimeException("Trip not found"));
        checkAndAutoComplete(trip);
        return trip;
    }

    public List<Trip> getOrganizerTrips(Long organizerId) {
        List<Trip> trips = tripRepository.findByOrganizerId(organizerId);
        trips.forEach(this::checkAndAutoComplete);
        return trips;
    }

    public void joinTrip(Long tripId, Long userId, String message) {
        TripRequest existingRequest = tripRequestRepository.findByUserId(userId).stream()
                .filter(req -> req.getTrip().getId().equals(tripId))
                .findFirst()
                .orElse(null);

        if (existingRequest != null) {
            if (existingRequest.getStatus() == TripRequest.RequestStatus.PENDING ||
                    existingRequest.getStatus() == TripRequest.RequestStatus.ACCEPTED) {
                throw new RuntimeException("You have already requested to join this trip.");
            }
            // If Cancelled or Rejected, allow re-join by updating the existing request
        }

        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new RuntimeException("Trip not found"));

        checkAndAutoComplete(trip);

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Check if trip is full (Current Participants + 1 Organizer vs Required)
        // Actually requiredPersons usually includes organizer or not?
        // Let's assume requiredPersons is the Total capacity including organizer?
        // Or "Required Persons" implies "People needed to join"?
        // Usually "Required Persons" in this context = Max Capacity.
        // Let's count current participants.
        long currentCount = tripParticipantRepository.findByTripId(tripId).size();
        // +1 for Organizer if he is not in participants list (he isn't usually, but
        // stored in trip.organizer)
        // If limit is strict:
        if (currentCount >= trip.getRequiredPersons()) {
            throw new RuntimeException("Trip is full. Cannot join.");
        }

        if (existingRequest != null) {
            // Reactivate existing request
            existingRequest.setMessage(message);
            existingRequest.setStatus(TripRequest.RequestStatus.PENDING);
            existingRequest.setCreatedAt(java.time.LocalDateTime.now());
            tripRequestRepository.save(existingRequest);
        } else {
            TripRequest request = new TripRequest();
            request.setTrip(trip);
            request.setUser(user);
            request.setMessage(message);
            request.setStatus(TripRequest.RequestStatus.PENDING);
            request.setCreatedAt(java.time.LocalDateTime.now());
            tripRequestRepository.save(request);
        }
    }

    public List<com.tripmate.dto.TripRequestDTO> getTripRequests(Long tripId) {
        return tripRequestRepository.findByTripId(tripId).stream().map(req -> {
            com.tripmate.dto.TripRequestDTO dto = new com.tripmate.dto.TripRequestDTO();
            dto.setId(req.getId());
            dto.setTripId(req.getTrip().getId());
            dto.setDestinationName(req.getTrip().getLocation().getName());
            dto.setUserId(req.getUser().getId());
            dto.setUserName(req.getUser().getName());
            dto.setUserEmail(req.getUser().getEmail());
            dto.setMessage(req.getMessage());
            dto.setStatus(req.getStatus());
            dto.setCreatedAt(req.getCreatedAt());
            dto.setBookingsFinalizedAt(req.getTrip().getBookingsFinalizedAt());

            // Populate Payment Info
            // Populate Payment Info
            try {
                dto.setPaidAmount(
                        paymentRepository.sumAmountByTripIdAndUserId(tripId, req.getUser().getId()) == null ? 0.0
                                : paymentRepository.sumAmountByTripIdAndUserId(tripId, req.getUser().getId()));

                invoiceSplitRepository.findByInvoice_Trip_IdAndUserId(tripId, req.getUser().getId())
                        .ifPresent(split -> {
                            dto.setPaymentStatus(split.getStatus().name());
                        });
            } catch (Exception e) {
                // Ignore if no invoice/payment found
            }

            return dto;
        }).collect(java.util.stream.Collectors.toList());
    }

    public com.tripmate.dto.TripRequestDTO getTripRequestByUser(Long tripId, Long userId) {
        return tripRequestRepository.findByUserId(userId).stream()
                .filter(req -> req.getTrip().getId().equals(tripId))
                .findFirst()
                .map(req -> {
                    com.tripmate.dto.TripRequestDTO dto = new com.tripmate.dto.TripRequestDTO();
                    dto.setId(req.getId());
                    dto.setTripId(req.getTrip().getId());
                    dto.setUserId(req.getUser().getId());
                    dto.setMessage(req.getMessage());
                    dto.setStatus(req.getStatus());
                    dto.setCreatedAt(req.getCreatedAt());

                    // Fetch payment status if available
                    // Fetch payment status if available
                    try {
                        Double paid = paymentRepository.sumAmountByTripIdAndUserId(req.getTrip().getId(),
                                req.getUser().getId());
                        dto.setPaidAmount(paid == null ? 0.0 : paid);

                        invoiceSplitRepository
                                .findByInvoice_Trip_IdAndUserId(req.getTrip().getId(), req.getUser().getId())
                                .ifPresent(split -> {
                                    dto.setPaymentStatus(split.getStatus().name());
                                });
                    } catch (Exception e) {
                    }

                    return dto;
                }).orElse(null);
    }

    public List<com.tripmate.dto.TripRequestDTO> getUserRequests(Long userId) {
        return tripRequestRepository.findByUserId(userId).stream().map(req -> {
            checkAndAutoComplete(req.getTrip()); // Ensure status is up to date

            com.tripmate.dto.TripRequestDTO dto = new com.tripmate.dto.TripRequestDTO();
            dto.setId(req.getId());
            dto.setTripId(req.getTrip().getId());
            dto.setDestinationName(req.getTrip().getLocation().getName());
            dto.setUserId(req.getUser().getId());
            dto.setUserName(req.getUser().getName());
            dto.setUserEmail(req.getUser().getEmail());
            dto.setMessage(req.getMessage());
            dto.setStatus(req.getStatus());
            dto.setCreatedAt(req.getCreatedAt());

            // Populate additional fields
            dto.setStartDate(req.getTrip().getStartDate());
            dto.setEndDate(req.getTrip().getEndDate());
            dto.setBudget(req.getTrip().getBudget());
            dto.setOrganizerName(req.getTrip().getOrganizer().getName());
            dto.setBookingsFinalizedAt(req.getTrip().getBookingsFinalizedAt());

            dto.setTripStatus(req.getTrip().getStatus().name());

            // Populate Payment Status
            try {
                // Check if ANY payment exists for this trip (by anyone)
                boolean anyPayment = !paymentRepository.findByTripId(req.getTrip().getId()).isEmpty();
                dto.setHasAnyPayment(anyPayment);

                Double paid = paymentRepository.sumAmountByTripIdAndUserId(req.getTrip().getId(),
                        req.getUser().getId());
                dto.setPaidAmount(paid == null ? 0.0 : paid);

                invoiceSplitRepository.findByInvoice_Trip_IdAndUserId(req.getTrip().getId(), req.getUser().getId())
                        .ifPresent(split -> {
                            // If split status is PAID, set paymentStatus = PAID
                            // We can also return PENDING if invoice exists but not paid
                            dto.setPaymentStatus(split.getStatus().name());
                        });
            } catch (Exception e) {
                // Ignore errors to prevent crash
            }

            // Check if reviewed
            boolean hasReviewed = reviewRepository.existsByTripIdAndReviewerId(req.getTrip().getId(),
                    req.getUser().getId());
            dto.setHasReviewed(hasReviewed);
            dto.setCancelledBy(req.getTrip().getCancelledBy());
            dto.setTripStatus(req.getTrip().getStatus().name());

            return dto;
        }).collect(java.util.stream.Collectors.toList());
    }

    public void updateRequestStatus(Long requestId, String status) {
        TripRequest request = tripRequestRepository.findById(requestId)
                .orElseThrow(() -> new RuntimeException("Request not found"));

        TripRequest.RequestStatus newStatus = TripRequest.RequestStatus.valueOf(status);

        // Check limit if accepting
        if (newStatus == TripRequest.RequestStatus.ACCEPTED) {
            Trip trip = request.getTrip();
            long currentCount = tripParticipantRepository.findByTripId(trip.getId()).size();
            if (currentCount >= trip.getRequiredPersons()) {
                throw new RuntimeException("Cannot accept request. Trip is already full.");
            }
        }

        request.setStatus(newStatus);
        tripRequestRepository.save(request);

        // If accepted, add to participants list
        if (newStatus == TripRequest.RequestStatus.ACCEPTED) {
            Trip trip = request.getTrip();
            User user = request.getUser();

            if (!tripParticipantRepository.existsByTripIdAndUserId(trip.getId(), user.getId())) {
                TripParticipant participant = new TripParticipant();
                participant.setTrip(trip);
                participant.setUser(user);
                participant.setJoinedAt(java.time.LocalDateTime.now());
                tripParticipantRepository.save(participant);
            }
        }
    }

    public void cancelTrip(Long tripId, Long organizerId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new RuntimeException("Trip not found"));

        // Allow Admin or Organizer
        boolean isAdmin = false;
        try {
            User user = userRepository.findById(organizerId).orElse(null);
            if (user != null && user.getRoles().stream().anyMatch(r -> r.getName().equals("ROLE_ADMIN"))) {
                isAdmin = true;
            }
        } catch (Exception e) {
        }

        // Strict Validation: Cannot cancel if COMPLETED
        // "and as the status gets changed to Trip Completed... admin cancel trip button
        // will not be visible" (Frontend)
        // Backend Check:
        checkAndAutoComplete(trip);
        if (trip.getStatus() == Trip.TripStatus.COMPLETED) {
            throw new RuntimeException("Cannot cancel trip: Trip is already completed.");
        }

        if (!isAdmin && !trip.getOrganizer().getId().equals(organizerId)) {
            throw new RuntimeException("You are not authorized to cancel this trip.");
        }

        // Check for existing payments
        List<Payment> payments = paymentRepository.findByTripId(tripId);
        if (!payments.isEmpty()) {
            if (!isAdmin) {
                throw new RuntimeException("Cannot cancel trip: Payments have already been made by participants.");
            } else {
                // Admin logic: Refund all payments (Logic: Mark Invoice Splits as REFUNDED)
                invoiceSplitRepository.findByInvoice_Trip_Id(tripId).forEach(split -> {
                    if (split.getStatus() == com.tripmate.entity.InvoiceSplit.SplitStatus.PAID) {
                        split.setStatus(com.tripmate.entity.InvoiceSplit.SplitStatus.REFUNDED);
                        invoiceSplitRepository.save(split);
                    }
                });
            }
        }

        trip.setStatus(Trip.TripStatus.CANCELLED);
        trip.setCancelledBy(isAdmin ? "ADMIN" : "ORGANIZER");
        tripRepository.save(trip);
    }

    @Autowired
    private InvoiceRepository invoiceRepository;

    public void finalizeBookings(Long tripId, Long organizerId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new RuntimeException("Trip not found"));

        if (!trip.getOrganizer().getId().equals(organizerId)) {
            throw new RuntimeException("You are not authorized to finalize this trip.");
        }

        if (trip.getBookingsFinalizedAt() != null) {
            throw new RuntimeException("Trip is already finalized.");
        }

        // Check if Invoice exists and is PAID
        com.tripmate.entity.Invoice invoice = invoiceRepository.findByTripId(tripId)
                .orElseThrow(() -> new RuntimeException("Cannot finalize: No invoice generated."));

        if (invoice.getStatus() != com.tripmate.entity.Invoice.InvoiceStatus.PAID) {
            throw new RuntimeException("Cannot finalize: All participants must pay their share first.");
        }

        trip.setBookingsFinalizedAt(java.time.LocalDateTime.now());
        trip.setStatus(Trip.TripStatus.TRIP_ORGANIZED); // User wanted TRIP_ORGANIZED or COMPLETED? Screenshot showed
                                                        // TRIP_ORGANIZED.
        // Let's use TRIP_ORGANIZED as "Closed/Finalized"
        tripRepository.save(trip);
    }

    @Transactional
    public void leaveTrip(Long tripId, Long userId) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new RuntimeException("Trip not found"));

        if (trip.getStatus() == Trip.TripStatus.INVOICE_MAILED || trip.getStatus() == Trip.TripStatus.COMPLETED) {
            throw new RuntimeException("Cannot leave trip after invoice has been mailed.");
        }

        // Remove from participants
        TripParticipant participant = tripParticipantRepository.findByTripIdAndUserId(tripId, userId)
                .orElseThrow(() -> new RuntimeException("You are not a participant of this trip."));
        tripParticipantRepository.delete(participant);

        // Update Request Status
        TripRequest request = tripRequestRepository.findByUserId(userId).stream()
                .filter(req -> req.getTrip().getId().equals(tripId))
                .findFirst()
                .orElse(null);

        if (request != null) {
            request.setStatus(TripRequest.RequestStatus.CANCELLED);
            tripRequestRepository.save(request);
        }

        // Notify Organizer
        try {
            String subject = "Trip Update: Participant Left";
            String body = "User " + participant.getUser().getName() + " (" + participant.getUser().getEmail() +
                    ") has left your trip: " + trip.getLocation().getName() + ".\n\n" +
                    "A spot has opened up for other participants.";
            emailService.sendEmail(trip.getOrganizer().getEmail(), subject, body);
        } catch (Exception e) {
            // Log but don't fail the operation

        }
    }

    public List<com.tripmate.dto.TripRequestDTO> getCancelledRequestsForOrganizer(Long organizerId) {
        return tripRequestRepository.findRequestsByOrganizerAndStatus(organizerId, TripRequest.RequestStatus.CANCELLED)
                .stream()
                .map(req -> {
                    com.tripmate.dto.TripRequestDTO dto = new com.tripmate.dto.TripRequestDTO();
                    dto.setId(req.getId());
                    dto.setTripId(req.getTrip().getId());
                    dto.setDestinationName(req.getTrip().getLocation().getName());
                    dto.setUserId(req.getUser().getId());
                    dto.setUserName(req.getUser().getName());
                    dto.setCancelledBy(req.getTrip().getCancelledBy()); // Might be null if user cancelled self
                    return dto;
                }).collect(java.util.stream.Collectors.toList());
    }

    public List<com.tripmate.dto.TripRequestDTO> getUnviewedCancelledRequests(Long organizerId) {
        return tripRequestRepository
                .findByTrip_Organizer_IdAndStatusAndViewedByOrganizerFalse(organizerId,
                        TripRequest.RequestStatus.CANCELLED)
                .stream()
                .map(req -> {
                    com.tripmate.dto.TripRequestDTO dto = new com.tripmate.dto.TripRequestDTO();
                    dto.setId(req.getId());
                    dto.setTripId(req.getTrip().getId());
                    dto.setDestinationName(req.getTrip().getLocation().getName());
                    dto.setUserId(req.getUser().getId());
                    dto.setUserName(req.getUser().getName());
                    return dto;
                }).collect(java.util.stream.Collectors.toList());
    }

    public void dismissRequestAlert(Long requestId) {
        TripRequest request = tripRequestRepository.findById(requestId)
                .orElseThrow(() -> new RuntimeException("Request not found"));
        request.setViewedByOrganizer(true);
        tripRequestRepository.save(request);
    }
}
