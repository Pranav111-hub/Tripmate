package com.tripmate.service;

import com.tripmate.dto.BookingDTO;
import com.tripmate.entity.*;
import com.tripmate.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BookingService {

    @Autowired
    private HotelBookingRepository hotelBookingRepository;

    @Autowired
    private SightseeingBookingRepository sightseeingBookingRepository;

    @Autowired
    private TripRepository tripRepository;

    @Autowired
    private HotelRepository hotelRepository;

    @Autowired
    private SightseeingRepository sightseeingRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private TripParticipantRepository tripParticipantRepository;

    @Autowired
    private TripRequestRepository tripRequestRepository;

    @Transactional
    public void addBooking(BookingDTO bookingDTO, Long tripId) {
        Trip trip = tripRepository.findById(tripId).orElseThrow(() -> new RuntimeException("Trip not found"));

        if (trip.getBookingsFinalizedAt() != null) {
            throw new RuntimeException("Cannot add bookings. The organizer has finalized the trip.");
        }

        if ("HOTEL".equalsIgnoreCase(bookingDTO.getType())) {
            // Logic to find hotel by name or id (assuming name passed in DTO or extend DTO
            // to have itemId)
            Hotel hotel = hotelRepository.findById(Long.parseLong(bookingDTO.getName()))
                    .orElseThrow(() -> new RuntimeException("Hotel not found"));

            HotelBooking booking = new HotelBooking();
            booking.setTrip(trip);
            booking.setHotel(hotel);
            booking.setCheckInDate(bookingDTO.getDateFrom());
            booking.setCheckOutDate(bookingDTO.getDateTo());
            booking.setTotalCost(bookingDTO.getCost());

            hotelBookingRepository.save(booking);

        } else if ("SIGHTSEEING".equalsIgnoreCase(bookingDTO.getType())) {
            Sightseeing ss = sightseeingRepository.findById(Long.parseLong(bookingDTO.getName()))
                    .orElseThrow(() -> new RuntimeException("Sightseeing not found"));

            SightseeingBooking booking = new SightseeingBooking();
            booking.setTrip(trip);
            booking.setSightseeing(ss);
            booking.setVisitDate(bookingDTO.getDateFrom());
            booking.setCost(bookingDTO.getCost());

            sightseeingBookingRepository.save(booking);
        }

        // Validate Budget

        // Re-fetch bookings including the new one? No, the new one is saved but not
        // flushed/committed fully potentially?
        // Actually, we called save() on repository.
        // Let's sum up everything.
        // Better approach: Sum existing BEFORE save, add new cost, then check.
        // But since I can't easily undo the 'else if' block variables scope without
        // refactoring,
        // I will do a flush and check total. If exceeded, throw exception (Transaction
        // will rollback).

        hotelBookingRepository.flush();
        sightseeingBookingRepository.flush();

        double totalCost = 0;
        for (HotelBooking hb : hotelBookingRepository.findByTripId(tripId))
            totalCost += hb.getTotalCost();
        for (SightseeingBooking sb : sightseeingBookingRepository.findByTripId(tripId))
            totalCost += sb.getCost();

        // Check budget per person
        long participantsCount = tripParticipantRepository.findByTripId(tripId).size();
        // Add organizer to the count (total people sharing cost)
        long totalPeople = participantsCount + 1;

        if ((totalCost / totalPeople) > trip.getBudget()) {
            throw new RuntimeException(
                    "Budget Limit Constraint: Individual share ₹" + (totalCost / totalPeople)
                            + " exceeds per-person budget ₹" + trip.getBudget());
        }

        // Auto-Reject Pending Requests if this is the first booking (Transitioning from
        // TRIP_ORGANIZED)
        // Auto-Reject Pending Requests if this is the first booking (Transitioning from
        // CREATED or TRIP_ORGANIZED)
        if (trip.getStatus() == Trip.TripStatus.CREATED || trip.getStatus() == Trip.TripStatus.TRIP_ORGANIZED) {
            java.util.List<TripRequest> pendingRequests = tripRequestRepository.findByTripIdAndStatus(tripId,
                    TripRequest.RequestStatus.PENDING);
            for (TripRequest req : pendingRequests) {
                req.setStatus(TripRequest.RequestStatus.REJECTED);
                tripRequestRepository.save(req);
            }
            trip.setStatus(Trip.TripStatus.BOOKING_STARTED);
        } else if (trip.getStatus() != Trip.TripStatus.INVOICE_MAILED
                && trip.getStatus() != Trip.TripStatus.COMPLETED) {
            // Ensure status is BOOKING_STARTED if not in advanced stages
            trip.setStatus(Trip.TripStatus.BOOKING_STARTED);
        }

        tripRepository.save(trip);
        hotelBookingRepository.flush();
        sightseeingBookingRepository.flush();
    }

    public java.util.List<BookingDTO> getBookings(Long tripId) {
        java.util.List<BookingDTO> bookings = new java.util.ArrayList<>();

        // Fetch trip to identify organizer (who pays initially)
        Trip trip = tripRepository.findById(tripId).orElse(null);
        if (trip == null)
            return bookings;

        // Find last payment date for the organizer or user
        // Optimally, we check if the *Invoice* is paid, but per request: “when amount
        // is been paid... action delete must not be visible”
        // We'll approximate this by checking if ANY payment exists for this trip by the
        // organizer/user that covers these.
        // Simplified Logic: Fetch all payments for this trip. The latest payment date
        // is the cutoff.
        // Anything created BEFORE that date is considered PAID.

        java.time.LocalDateTime lastPaymentDate = java.time.LocalDateTime.MIN;
        java.util.List<Payment> payments = paymentRepository.findByTripId(tripId);
        // assuming we have findByTripId. If not, we might need to add it or filter.
        // Actually, we should look at payments from the perspective of "Has this
        // booking been invoiced and paid?"
        // But since we don't link Payment -> Booking directly, we use the timestamp
        // logic agreed in plan.

        for (Payment p : payments) {
            if (p.getPaymentDate() != null && p.getPaymentDate().isAfter(lastPaymentDate)) {
                lastPaymentDate = p.getPaymentDate();
            }
        }

        final java.time.LocalDateTime cutoffDate = lastPaymentDate;

        hotelBookingRepository.findByTripId(tripId).forEach(hb -> {
            BookingDTO dto = new BookingDTO();
            dto.setId(hb.getId());
            dto.setType("HOTEL");
            dto.setName(hb.getHotel().getName());
            dto.setDateFrom(hb.getCheckInDate());
            dto.setDateTo(hb.getCheckOutDate());
            dto.setCost(hb.getTotalCost());

            boolean isPaid = hb.getCreatedAt() != null && hb.getCreatedAt().isBefore(cutoffDate);
            dto.setStatus(isPaid ? "PAID" : "PENDING");
            dto.setCanDelete(!isPaid);

            bookings.add(dto);
        });

        sightseeingBookingRepository.findByTripId(tripId).forEach(sb -> {
            BookingDTO dto = new BookingDTO();
            dto.setId(sb.getId());
            dto.setType("SIGHTSEEING");
            dto.setName(sb.getSightseeing().getName());
            dto.setDateFrom(sb.getVisitDate());
            dto.setCost(sb.getCost());

            boolean isPaid = sb.getCreatedAt() != null && sb.getCreatedAt().isBefore(cutoffDate);
            dto.setStatus(isPaid ? "PAID" : "PENDING");
            dto.setCanDelete(!isPaid);

            bookings.add(dto);
        });

        return bookings;
    }

    @Transactional
    public Long deleteBooking(Long id, String type) {
        Long tripId = null;
        Trip trip = null;
        java.time.LocalDateTime bookingCreatedAt = null;

        // 1. Fetch Booking
        if ("HOTEL".equalsIgnoreCase(type)) {
            HotelBooking hb = hotelBookingRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Booking not found"));
            tripId = hb.getTrip().getId();
            trip = hb.getTrip();
            bookingCreatedAt = hb.getCreatedAt();
        } else if ("SIGHTSEEING".equalsIgnoreCase(type)) {
            SightseeingBooking sb = sightseeingBookingRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Booking not found"));
            tripId = sb.getTrip().getId();
            trip = sb.getTrip();
            bookingCreatedAt = sb.getCreatedAt();
        } else {
            throw new RuntimeException("Invalid booking type");
        }

        // 2. Strict Check: Has this been paid for?
        // Logic: If booking created BEFORE the last payment date, it is considered
        // PAID/LOCKED.
        java.time.LocalDateTime lastPaymentDate = java.time.LocalDateTime.MIN;
        java.util.List<Payment> payments = paymentRepository.findByTripId(tripId);

        for (Payment p : payments) {
            // We only care if meaningful payments exist (amount > 0) or simple existence
            if (p.getPaymentDate() != null && p.getPaymentDate().isAfter(lastPaymentDate)) {
                lastPaymentDate = p.getPaymentDate();
            }
        }

        // If booking is older than the last payment, it means it was included in that
        // payment cycle.
        // (Assuming simple flow where Invoice covers all current bookings).
        if (bookingCreatedAt != null && bookingCreatedAt.isBefore(lastPaymentDate)) {
            throw new RuntimeException(
                    "Cannot delete this booking because payments have already been made against it.");
        }

        // 3. Delete if Safe
        if ("HOTEL".equalsIgnoreCase(type)) {
            hotelBookingRepository.deleteById(id);
            hotelBookingRepository.flush();
        } else {
            sightseeingBookingRepository.deleteById(id);
            sightseeingBookingRepository.flush();
        }

        // Reset Status to trigger re-invoice for unpaid items if needed
        trip.setStatus(Trip.TripStatus.BOOKING_STARTED);
        tripRepository.save(trip);

        return tripId;
    }

    // processRefund removed as it is no longer allowed to delete paid items.
}
