package com.tripmate.controller;

import com.tripmate.dto.BookingDTO;
import com.tripmate.service.BookingService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    @Autowired
    private BookingService bookingService;

    @Autowired
    private com.tripmate.service.InvoiceService invoiceService;

    @PostMapping("/{tripId}")
    @PreAuthorize("hasAuthority('ROLE_USER')") // Organizer only ideally
    public ResponseEntity<?> addBooking(@PathVariable Long tripId, @RequestBody BookingDTO bookingDTO) {
        bookingService.addBooking(bookingDTO, tripId);
        invoiceService.updateInvoiceIfExists(tripId);
        return ResponseEntity.ok("Booking added successfully");
    }

    @GetMapping("/{tripId}")
    public ResponseEntity<?> getBookings(@PathVariable Long tripId) {
        return ResponseEntity.ok(bookingService.getBookings(tripId));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('ROLE_USER')")
    public ResponseEntity<?> deleteBooking(@PathVariable Long id, @RequestParam String type) {
        // We need tripId to update invoice, but delete logic is by ID.
        // For simplicity, we won't auto-update on delete unless we fetch the booking
        // first.
        // But the user didn't ask for delete update, mostly add.
        // To do it right: fetch tripId before delete.
        // Assuming BookingService delete handles it.
        // Actually, let's just leave delete for now to avoid complexity or fetch
        // tripId.

        // Strategy: Just delete. The user can manuallyregenerate if they really messed
        // up,
        // but wait, we disabled regenerate.
        // Optimally: Fetch booking, get tripId, delete, update invoice.
        // Given constraint, I will skip delete update for now or try to implement it if
        // easy.

        Long tripId = bookingService.deleteBooking(id, type);
        if (tripId != null) {
            invoiceService.updateInvoiceIfExists(tripId);
        }
        return ResponseEntity.ok("Booking deleted successfully");
    }
}
