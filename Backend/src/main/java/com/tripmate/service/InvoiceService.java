package com.tripmate.service;

import com.tripmate.entity.*;
import com.tripmate.repository.*;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.ArrayList;

@Service
public class InvoiceService {

    @Autowired
    private InvoiceRepository invoiceRepository;

    @Autowired
    private InvoiceSplitRepository invoiceSplitRepository;

    @Autowired
    private TripRepository tripRepository;

    @Autowired
    private HotelBookingRepository hotelBookingRepository;

    @Autowired
    private SightseeingBookingRepository sightseeingBookingRepository;

    @Autowired
    private TripParticipantRepository tripParticipantRepository;

    @Autowired
    private EmailService emailService;

    @Transactional
    public Invoice generateInvoice(Long tripId) {
        return generateInvoiceInternal(tripId).invoice;
    }

    @Transactional
    public com.tripmate.dto.InvoiceDTO generateInvoiceDTO(Long tripId) {
        InvoiceResult result = generateInvoiceInternal(tripId);
        return convertToDTO(result.invoice, result.splits);
    }

    private InvoiceResult generateInvoiceInternal(Long tripId) {
        Trip trip = tripRepository.findById(tripId).orElseThrow(() -> new RuntimeException("Trip not found"));

        Double totalCost = 0.0;
        List<HotelBooking> hotelBookings = hotelBookingRepository.findByTripId(tripId);
        for (HotelBooking hb : hotelBookings)
            totalCost += hb.getTotalCost();

        List<SightseeingBooking> ssBookings = sightseeingBookingRepository.findByTripId(tripId);
        for (SightseeingBooking sb : ssBookings)
            totalCost += sb.getCost();

        Invoice invoice = invoiceRepository.findByTripId(tripId).orElse(new Invoice());

        invoice.setTrip(trip);
        invoice.setTotalAmount(totalCost);
        invoice.setStatus(Invoice.InvoiceStatus.GENERATED);
        invoice = invoiceRepository.save(invoice);

        // Smart Merge of Splits
        List<TripParticipant> participants = tripParticipantRepository.findByTripId(tripId);
        // Include Organizer
        List<User> allUsers = new ArrayList<>();
        allUsers.add(trip.getOrganizer());
        for (TripParticipant p : participants) {
            allUsers.add(p.getUser());
        }

        double splitAmount = totalCost / allUsers.size();
        List<InvoiceSplit> currentSplits = new ArrayList<>();

        // Fetch existing splits to update
        List<InvoiceSplit> existingSplits = invoiceSplitRepository.findByInvoiceId(invoice.getId());

        for (User user : allUsers) {
            InvoiceSplit split = existingSplits.stream()
                    .filter(s -> s.getUser().getId().equals(user.getId()))
                    .findFirst()
                    .orElse(new InvoiceSplit());

            if (split.getId() == null) {
                // New Split
                split.setInvoice(invoice);
                split.setUser(user);
                split.setStatus(InvoiceSplit.SplitStatus.PENDING);
            } else {
                // Existing Split - Update logic
                // If amount changed significantly and it was PAID, reset to PENDING so they pay
                // difference
                if (Math.abs(split.getAmount() - splitAmount) > 0.1) {
                    if (split.getStatus() == InvoiceSplit.SplitStatus.PAID) {
                        split.setStatus(InvoiceSplit.SplitStatus.PENDING);
                    }
                }
            }
            split.setAmount(splitAmount);
            currentSplits.add(invoiceSplitRepository.save(split));
        }

        // Optional: Handle users removed from trip? (Not in scope yet, but good
        // practice)
        // For now, we only add/update.

        // Recalculate Invoice Status based on splits
        updateInvoiceStatus(invoice, currentSplits);

        trip.setStatus(Trip.TripStatus.INVOICE_GENERATED);
        tripRepository.save(trip);

        return new InvoiceResult(invoice, currentSplits);
    }

    private void updateInvoiceStatus(Invoice invoice, List<InvoiceSplit> splits) {
        boolean anyPaid = false;
        boolean allPaid = !splits.isEmpty();

        for (InvoiceSplit s : splits) {
            // Start of Loop Logic
            // 1. Enforce REFUNDED if logic matches (Self-Healing)
            if (invoice.getTrip().getStatus() == Trip.TripStatus.CANCELLED
                    && "ADMIN".equals(invoice.getTrip().getCancelledBy())) {
                if (s.getStatus() != InvoiceSplit.SplitStatus.REFUNDED) {
                    s.setStatus(InvoiceSplit.SplitStatus.REFUNDED);
                    invoiceSplitRepository.save(s);
                }
                continue; // Skip payment checks
            }

            // 2. Determine if we should skip standard payment checks
            if (s.getStatus() == InvoiceSplit.SplitStatus.REFUNDED) {
                continue;
            }

            // Check if already paid enough via PaymentRepository
            Double paid = paymentRepository.sumAmountByTripIdAndUserId(invoice.getTrip().getId(), s.getUser().getId());
            if (paid == null)
                paid = 0.0;

            // Auto-mark as PAID if covered (tolerance 0.01)
            if (paid >= s.getAmount() - 0.01) {
                if (s.getStatus() != InvoiceSplit.SplitStatus.PAID) {
                    s.setStatus(InvoiceSplit.SplitStatus.PAID);
                    invoiceSplitRepository.save(s);
                }
            }

            if (s.getStatus() == InvoiceSplit.SplitStatus.PAID) {
                anyPaid = true;
            } else {
                allPaid = false;
            }
        }

        if (allPaid)

        {
            invoice.setStatus(Invoice.InvoiceStatus.PAID);
        } else if (anyPaid) {
            invoice.setStatus(Invoice.InvoiceStatus.PARTIAL_PAID);
        } else {
            invoice.setStatus(Invoice.InvoiceStatus.GENERATED);
        }
        invoiceRepository.save(invoice);
    }

    private static class InvoiceResult {
        Invoice invoice;
        List<InvoiceSplit> splits;

        public InvoiceResult(Invoice invoice, List<InvoiceSplit> splits) {
            this.invoice = invoice;
            this.splits = splits;
        }

    }

    public Invoice getInvoiceByTripId(Long tripId) {
        return invoiceRepository.findByTripId(tripId).orElse(null);
    }

    @Transactional
    public com.tripmate.dto.InvoiceDTO getInvoiceDTOByTripId(Long tripId) {
        Invoice invoice = invoiceRepository.findByTripId(tripId).orElse(null);
        if (invoice == null) {
            return null;
        }
        // Sync check on fetch to be safe
        updateInvoiceIfExists(tripId);

        // Re-fetch after update
        invoice = invoiceRepository.findByTripId(tripId).orElse(null);
        List<InvoiceSplit> splits = invoiceSplitRepository.findByInvoiceId(invoice.getId());
        return convertToDTO(invoice, splits);
    }

    public void mailInvoice(Long invoiceId) {
        Invoice invoice = invoiceRepository.findById(invoiceId)
                .orElseThrow(() -> new RuntimeException("Invoice not found"));
        List<InvoiceSplit> splits = invoiceSplitRepository.findByInvoiceId(invoiceId);

        for (InvoiceSplit split : splits) {
            sendInvoiceEmail(split, invoice);
        }

        invoice.setStatus(Invoice.InvoiceStatus.MAILED);
        invoiceRepository.save(invoice);
        invoice.getTrip().setStatus(Trip.TripStatus.INVOICE_MAILED);
        tripRepository.save(invoice.getTrip());
    }

    @Autowired
    private PaymentRepository paymentRepository;

    @Transactional
    public void markSplitAsPaid(Long splitId) {
        InvoiceSplit split = invoiceSplitRepository.findById(splitId)
                .orElseThrow(() -> new RuntimeException("Invoice split not found"));

        if (split.getStatus() == InvoiceSplit.SplitStatus.PAID) {
            // It might already be paid, but we allow re-verification or idempotent calls
            // But usually we throw.
            // throw new RuntimeException("This split is already paid.");
        }

        split.setStatus(InvoiceSplit.SplitStatus.PAID);
        invoiceSplitRepository.save(split);

        // Calculate amount to pay (Diff)
        Double alreadyPaid = paymentRepository.sumAmountByTripIdAndUserId(split.getInvoice().getTrip().getId(),
                split.getUser().getId());
        if (alreadyPaid == null)
            alreadyPaid = 0.0;

        Double amountToPay = split.getAmount() - alreadyPaid;

        if (amountToPay > 0.01) { // Only record if positive
            // Record Payment in History
            Payment payment = new Payment();
            payment.setUser(split.getUser());
            payment.setTrip(split.getInvoice().getTrip());
            payment.setAmount(amountToPay);
            payment.setStatus("SUCCESS");
            payment.setPaymentDate(java.time.LocalDateTime.now());
            paymentRepository.save(payment);

            // Send Payment Confirmation Email
            sendPaymentSuccessEmail(payment, split.getInvoice().getTrip());
        }

        // Check if all splits are paid
        Invoice invoice = split.getInvoice();
        List<InvoiceSplit> allSplits = invoiceSplitRepository.findByInvoiceId(invoice.getId());

        updateInvoiceStatus(invoice, allSplits);
    }

    public void mailInvoiceToUser(Long invoiceId, Long userId) {
        Invoice invoice = invoiceRepository.findById(invoiceId)
                .orElseThrow(() -> new RuntimeException("Invoice not found"));
        InvoiceSplit split = invoiceSplitRepository.findByInvoiceId(invoiceId).stream()
                .filter(s -> s.getUser().getId().equals(userId))
                .findFirst()
                .orElseThrow(() -> new RuntimeException("User not found in invoice splits"));

        sendInvoiceEmail(split, invoice);

        // Update status as requested
        if (invoice.getStatus() != Invoice.InvoiceStatus.MAILED) {
            invoice.setStatus(Invoice.InvoiceStatus.MAILED);
            invoiceRepository.save(invoice);
            invoice.getTrip().setStatus(Trip.TripStatus.INVOICE_MAILED);
            tripRepository.save(invoice.getTrip());
        }
    }

    private com.tripmate.dto.InvoiceDTO convertToDTO(Invoice invoice, List<InvoiceSplit> splits) {
        if (invoice == null)
            return null;
        com.tripmate.dto.InvoiceDTO dto = new com.tripmate.dto.InvoiceDTO();
        dto.setId(invoice.getId());
        dto.setTripId(invoice.getTrip().getId());
        dto.setTripLocationName(invoice.getTrip().getLocation().getName());
        dto.setTotalAmount(invoice.getTotalAmount());
        dto.setStatus(invoice.getStatus());
        dto.setOrganizerId(invoice.getTrip().getOrganizer().getId());

        if (splits == null) {
            splits = invoiceSplitRepository.findByInvoiceId(invoice.getId());
        }

        // Final pass logic for DTO
        final Long tripId = invoice.getTrip().getId(); // effectively final for lambda

        List<com.tripmate.dto.InvoiceSplitDTO> splitDTOs = splits.stream().map(s -> {
            com.tripmate.dto.InvoiceSplitDTO sDto = new com.tripmate.dto.InvoiceSplitDTO();
            sDto.setId(s.getId());
            sDto.setUserId(s.getUser().getId());
            sDto.setUserName(s.getUser().getName());
            sDto.setUserEmail(s.getUser().getEmail());
            sDto.setAmount(s.getAmount());

            Double paid = paymentRepository.sumAmountByTripIdAndUserId(tripId, s.getUser().getId());
            sDto.setPaidAmount(paid == null ? 0.0 : paid);

            sDto.setStatus(s.getStatus());
            return sDto;
        }).collect(java.util.stream.Collectors.toList());

        dto.setSplits(splitDTOs);
        return dto;
    }

    private void sendInvoiceEmail(InvoiceSplit split, Invoice invoice) {
        String email = split.getUser().getEmail();
        String subject = "Trip Mate Invoice - " + invoice.getTrip().getLocation().getName();
        String body = "Hello " + split.getUser().getName() + ",\n\n" +
                "An invoice has been generated for your trip to " + invoice.getTrip().getLocation().getName() + ".\n" +
                "Total Trip Cost: ₹" + invoice.getTotalAmount() + "\n" +
                "Your Share: ₹" + split.getAmount() + "\n\n" +
                "Please pay your share at earliest convenience.\n\n" +
                "Regards,\nTrip Mate Team";
        emailService.sendEmail(email, subject, body);
    }

    private void sendPaymentSuccessEmail(Payment payment, Trip trip) {
        try {
            String email = payment.getUser().getEmail();
            String subject = "Payment Received - Trip Mate";
            String body = "Hello " + payment.getUser().getName() + ",\n\n" +
                    "We have successfully received your payment of ₹" + String.format("%.2f", payment.getAmount()) +
                    " for the trip to " + trip.getLocation().getName() + ".\n\n" +
                    "Payment Date: " + payment.getPaymentDate() + "\n" +
                    "Payment ID: " + payment.getId() + "\n\n" +
                    "Thank you for choosing Trip Mate!\n\n" +
                    "Regards,\nTrip Mate Team";
            emailService.sendEmail(email, subject, body);
        } catch (Exception e) {

        }
    }

    @PersistenceContext
    private EntityManager entityManager;

    @Transactional
    public void updateInvoiceIfExists(Long tripId) {
        entityManager.clear(); // Clear cache to ensure fresh fetch of bookings
        Invoice invoice = invoiceRepository.findByTripId(tripId).orElse(null);
        if (invoice == null)
            return;

        double totalAmount = calculateTotalTripCost(tripId);
        invoice.setTotalAmount(totalAmount);

        List<InvoiceSplit> splits = invoiceSplitRepository.findByInvoiceId(invoice.getId());
        if (!splits.isEmpty()) {
            double splitAmount = totalAmount / splits.size();
            for (InvoiceSplit split : splits) {
                // If amount is different (meaning new booking added), reset status so they can
                // pay the new total
                if (Math.abs(split.getAmount() - splitAmount) > 0.1) {
                    if (split.getStatus() == InvoiceSplit.SplitStatus.PAID) {
                        split.setStatus(InvoiceSplit.SplitStatus.PENDING);
                    }
                }
                split.setAmount(splitAmount);
                invoiceSplitRepository.save(split);
            }
        }

        // Centralized Status Update
        updateInvoiceStatus(invoice, splits);
    }

    private double calculateTotalTripCost(Long tripId) {
        double hotelCost = hotelBookingRepository.findByTripId(tripId).stream().mapToDouble(HotelBooking::getTotalCost)
                .sum();
        double sightCost = sightseeingBookingRepository.findByTripId(tripId).stream()
                .mapToDouble(SightseeingBooking::getCost).sum();
        return hotelCost + sightCost;
    }
}
