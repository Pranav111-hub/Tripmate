package com.tripmate.service;

import com.tripmate.entity.Hotel;
import com.tripmate.entity.Location;
import com.tripmate.entity.Sightseeing;
import com.tripmate.entity.*;
import com.tripmate.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

@Service
public class AdminService {

    @Autowired
    private LocationRepository locationRepository;

    @Autowired
    private HotelRepository hotelRepository;

    @Autowired
    private SightseeingRepository sightseeingRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private TripRepository tripRepository;

    @Autowired
    private InvoiceRepository invoiceRepository;

    @Autowired
    private TripRequestRepository tripRequestRepository;

    @Autowired
    private ReviewRepository reviewRepository;

    @Autowired
    private TripParticipantRepository tripParticipantRepository;

    @Autowired
    private HotelBookingRepository hotelBookingRepository;

    @Autowired
    private SightseeingBookingRepository sightseeingBookingRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    public Location addLocation(String name, String description, MultipartFile image) {
        Location location = new Location();
        location.setName(name);
        location.setDescription(description);

        if (image != null && !image.isEmpty()) {
            try {
                String uploadDir = "uploads/";
                java.io.File directory = new java.io.File(uploadDir);
                if (!directory.exists()) {
                    directory.mkdirs();
                }

                String fileName = System.currentTimeMillis() + "_" + image.getOriginalFilename();
                Path filePath = Paths.get(uploadDir + fileName);
                Files.write(filePath, image.getBytes());

                location.setImageUrl("/uploads/" + fileName);
            } catch (IOException e) {
                throw new RuntimeException("Error saving image: " + e.getMessage());
            }
        }
        return locationRepository.save(location);
    }

    public List<Location> getAllLocations() {
        return locationRepository.findAll();
    }

    public Hotel addHotel(String name, String address, Double pricePerDay, Long locationId, MultipartFile image) {
        Hotel hotel = new Hotel();
        hotel.setName(name);
        hotel.setAddress(address);
        hotel.setPricePerDay(pricePerDay);
        Location location = locationRepository.findById(locationId)
                .orElseThrow(() -> new RuntimeException("Location not found"));
        hotel.setLocation(location);

        if (image != null && !image.isEmpty()) {
            try {
                String uploadDir = "uploads/";
                java.io.File directory = new java.io.File(uploadDir);
                if (!directory.exists())
                    directory.mkdirs();
                String fileName = System.currentTimeMillis() + "_" + image.getOriginalFilename();
                Files.write(Paths.get(uploadDir + fileName), image.getBytes());
                hotel.setImageUrl("/uploads/" + fileName);
            } catch (IOException e) {
                throw new RuntimeException("Error saving image: " + e.getMessage());
            }
        }
        return hotelRepository.save(hotel);
    }

    public Sightseeing addSightseeing(String name, Double price, Long locationId, MultipartFile image) {
        Sightseeing ss = new Sightseeing();
        ss.setName(name);
        ss.setPrice(price);
        Location location = locationRepository.findById(locationId)
                .orElseThrow(() -> new RuntimeException("Location not found"));
        ss.setLocation(location);

        if (image != null && !image.isEmpty()) {
            try {
                String uploadDir = "uploads/";
                java.io.File directory = new java.io.File(uploadDir);
                if (!directory.exists())
                    directory.mkdirs();
                String fileName = System.currentTimeMillis() + "_" + image.getOriginalFilename();
                Files.write(Paths.get(uploadDir + fileName), image.getBytes());
                ss.setImageUrl("/uploads/" + fileName);
            } catch (IOException e) {
                throw new RuntimeException("Error saving image: " + e.getMessage());
            }
        }
        return sightseeingRepository.save(ss);
    }

    public List<Hotel> getAllHotels() {
        return hotelRepository.findAll();
    }

    public List<Sightseeing> getAllSightseeing() {
        return sightseeingRepository.findAll();
    }

    public void deleteHotel(Long id) {
        if (hotelBookingRepository.count() > 0) {
            // Optional: check if THIS hotel is used.
            // Ideally we just try delete and let FK fail, but user wants hard delete.
            // Given the complexity of checking specific usage without a custom query (or
            // loading all bookings),
            // We will try deleteById.
        }
        hotelRepository.deleteById(id);
    }

    public void deleteSightseeing(Long id) {
        sightseeingRepository.deleteById(id);
    }

    public Map<String, Object> getStats() {
        Map<String, Object> stats = new HashMap<>();
        stats.put("totalUsers", userRepository.count());
        stats.put("totalTrips", tripRepository.countByStatusNot(Trip.TripStatus.CANCELLED));

        // Calculate revenue (sum of invoices)
        Double revenue = invoiceRepository.findAll().stream()
                .filter(i -> i.getTrip().getStatus() != Trip.TripStatus.CANCELLED)
                .mapToDouble(Invoice::getTotalAmount)
                .sum();
        stats.put("totalRevenue", revenue);

        return stats;
    }

    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    @Autowired
    private EmailService emailService;

    public User toggleBlockUser(Long userId) {
        User user = userRepository.findById(userId).orElseThrow(() -> new RuntimeException("User not found"));
        boolean newStatus = !user.isBlocked();
        user.setBlocked(newStatus);

        User savedUser = userRepository.save(user);

        // Send Email if Blocked
        // Send Email if Blocked or Unblocked
        if (newStatus) {
            String subject = "Account Blocked - TripMate";
            String body = "Dear " + user.getName() + ",\n\n" +
                    "Your account has been blocked by the administrator.\n" +
                    "Please contact support for further assistance.\n\n" +
                    "Regards,\nTripMate Team";
            try {
                emailService.sendEmail(user.getEmail(), subject, body);
            } catch (Exception e) {

            }
        } else {
            // Unblocked logic
            String subject = "Account Unblocked - TripMate";
            String body = "Dear " + user.getName() + ",\n\n" +
                    "Your account has been unblocked by the administrator.\n" +
                    "You can now login and use our services.\n\n" +
                    "Regards,\nTripMate Team";
            try {
                emailService.sendEmail(user.getEmail(), subject, body);
            } catch (Exception e) {

            }
        }
        return savedUser;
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
        trips.forEach(this::checkAndAutoComplete);
        return trips;
    }

    @Autowired
    private InvoiceSplitRepository invoiceSplitRepository;

    @org.springframework.transaction.annotation.Transactional
    public void deleteTrip(Long tripId) {
        tripRequestRepository.deleteByTripId(tripId);
        tripParticipantRepository.deleteByTripId(tripId);
        hotelBookingRepository.deleteByTripId(tripId);
        sightseeingBookingRepository.deleteByTripId(tripId);
        paymentRepository.deleteByTripId(tripId);
        reviewRepository.deleteByTripId(tripId);

        // Delete invoice splits first
        invoiceRepository.findByTripId(tripId).ifPresent(invoice -> {
            invoiceSplitRepository.deleteByInvoiceId(invoice.getId());
        });

        invoiceRepository.deleteByTripId(tripId);
        tripRepository.deleteById(tripId);
    }

    public void cancelTrip(Long tripId) {
        Trip trip = tripRepository.findById(tripId).orElseThrow(() -> new RuntimeException("Trip not found"));
        trip.setStatus(Trip.TripStatus.CANCELLED);
        trip.setCancelledBy("ADMIN");
        tripRepository.save(trip);

        // Refund Logic
        List<Payment> payments = paymentRepository.findByTripId(tripId);
        java.util.Map<Long, Double> userRefundMap = new java.util.HashMap<>();

        if (!payments.isEmpty()) {
            payments.forEach(p -> {
                // Only consider successful payments for refund
                if ("SUCCESS".equalsIgnoreCase(p.getStatus()) || "REFUNDED".equalsIgnoreCase(p.getStatus())) {
                    if (!"REFUNDED".equalsIgnoreCase(p.getStatus())) {
                        p.setStatus("REFUNDED");
                        paymentRepository.save(p);
                    }
                    if (p.getUser() != null) {
                        userRefundMap.put(p.getUser().getId(),
                                userRefundMap.getOrDefault(p.getUser().getId(), 0.0) + p.getAmount());
                    }
                }
            });

            // Also update Invoice Splits if invoice exists
            invoiceRepository.findByTripId(tripId).ifPresent(invoice -> {
                invoiceSplitRepository.findByInvoiceId(invoice.getId()).forEach(split -> {
                    if (split.getStatus() == InvoiceSplit.SplitStatus.PAID) {
                        split.setStatus(InvoiceSplit.SplitStatus.REFUNDED);
                        invoiceSplitRepository.save(split);
                        // Avoid double counting if payment record exists separately?
                        // Usually Payment table tracks actual transactions. InvoiceSplit tracks logical
                        // debt.
                        // If system uses Payment table for real money, calculating from Payment is
                        // safer.
                        // However, if some flows only update InvoiceSplit (e.g. manual mark as paid),
                        // we might miss it.
                        // But standard flow: Pay -> creates Payment record -> updates Split.
                        // So summing both will double count!
                        // "Payment" entity is the source of truth for money transaction.
                        // "InvoiceSplit" is the source of truth for "Status".
                        // So I should validly just rely on 'payments' list for AMOUNT.
                        // But I must update split status to REFUNDED for UI consistency.
                    }
                });
            });
        }

        // Send Emails to All Participants
        List<TripRequest> requests = tripRequestRepository.findByTripId(tripId);

        java.util.Set<User> usersToNotify = new java.util.HashSet<>();
        requests.stream()
                .filter(r -> r.getStatus() != TripRequest.RequestStatus.CANCELLED
                        && r.getStatus() != TripRequest.RequestStatus.REJECTED)
                .forEach(r -> usersToNotify.add(r.getUser()));
        usersToNotify.add(trip.getOrganizer());

        for (User user : usersToNotify) {
            Double refundAmount = userRefundMap.get(user.getId());
            boolean hasPaid = refundAmount != null && refundAmount > 0;

            String subject;
            String body;

            if (hasPaid) {
                subject = "Refund Initiated: Trip to " + trip.getLocation().getName() + " Cancelled";
                body = "Dear " + user.getName() + ",\n\n" +
                        "We regret to inform you that the trip to " + trip.getLocation().getName() + " ("
                        + trip.getStartDate() + " to " + trip.getEndDate()
                        + ") has been cancelled by the administrator.\n\n" +
                        "Since you have already made a payment, a full refund of ₹"
                        + String.format("%.2f", refundAmount)
                        + " has been initiated to your original payment method. It should reflect in your account within 5-7 business days.\n\n"
                        +
                        "We apologize for the inconvenience.\n\n" +
                        "Regards,\nTripMate Team";
            } else {
                subject = "Trip Cancelled: " + trip.getLocation().getName();
                body = "Dear " + user.getName() + ",\n\n" +
                        "We regret to inform you that the trip to " + trip.getLocation().getName() + " ("
                        + trip.getStartDate() + " to " + trip.getEndDate()
                        + ") has been cancelled by the administrator.\n\n" +
                        "As no payment was recorded for your account, no refund action is needed.\n\n" +
                        "We apologize for the inconvenience.\n\n" +
                        "Regards,\nTripMate Team";
            }

            try {
                emailService.sendEmail(user.getEmail(), subject, body);
            } catch (Exception e) {

            }
        }
    }

    public void deleteLocation(Long locationId) {
        // Check for ANY trips (Active or Past)
        List<Trip> trips = tripRepository.findByLocationId(locationId);
        if (!trips.isEmpty()) {
            long activeCount = trips.stream().filter(t -> t.getStatus() != Trip.TripStatus.CANCELLED).count();
            if (activeCount > 0) {
                throw new RuntimeException("Cannot delete Location: Trip is on going for that location name");
            } else {
                throw new RuntimeException("Cannot delete Location: It is associated with " + trips.size()
                        + " past/cancelled trips. Delete these trips from Trip Management first.");
            }
        }

        // Check for Configured Hotels
        List<Hotel> hotels = hotelRepository.findByLocationId(locationId);
        if (!hotels.isEmpty()) {
            throw new RuntimeException(
                    "Cannot delete Location: It has " + hotels.size() + " registered hotels. Remove them first.");
        }

        // Check for Configured Sightseeing
        List<Sightseeing> sightseeings = sightseeingRepository.findByLocationId(locationId);
        if (!sightseeings.isEmpty()) {
            throw new RuntimeException(
                    "Cannot delete Location: It has " + sightseeings.size() + " sightseeing spots. Remove them first.");
        }

        locationRepository.deleteById(locationId);
    }

    public void deleteUser(Long userId) {
        // Fetch user before deleting to get email
        User user = userRepository.findById(userId).orElseThrow(() -> new RuntimeException("User not found"));

        // Check active participation
        List<TripParticipant> participations = tripParticipantRepository.findByUserId(userId);
        boolean isTraveling = participations.stream()
                .anyMatch(p -> p.getTrip().getStatus() != Trip.TripStatus.CANCELLED &&
                        p.getTrip().getStatus() != Trip.TripStatus.COMPLETED);

        if (isTraveling) {
            throw new RuntimeException("Member of a trip so won't be deleted.");
        }

        // Check active organizer
        List<Trip> organizedTrips = tripRepository.findByOrganizerId(userId);
        boolean isOrganizing = organizedTrips.stream()
                .anyMatch(t -> t.getStatus() != Trip.TripStatus.CANCELLED &&
                        t.getStatus() != Trip.TripStatus.COMPLETED);

        if (isOrganizing) {
            throw new RuntimeException("Member of a trip so won't be deleted.");
        }

        try {
            userRepository.deleteById(userId);

            // Send Email Notification after successful delete (or before? if delete fails
            // we shouldn't send)
            // But if we send after, user object is in memory.
            String subject = "Account Deleted - TripMate";
            String body = "Dear " + user.getName() + ",\n\n" +
                    "Your TripMate account has been deleted by the administrator.\n" +
                    "Data associated with your account has been removed.\n\n" +
                    "Regards,\nTripMate Team";
            try {
                emailService.sendEmail(user.getEmail(), subject, body);
            } catch (Exception e) {

            }

        } catch (org.springframework.dao.DataIntegrityViolationException e) {
            throw new RuntimeException("Cannot delete user: User has past trip history or associated data.");
        }
    }
}
