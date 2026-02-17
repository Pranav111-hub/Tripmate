package com.tripmate.controller;

import com.tripmate.service.InvoiceService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/invoices")
public class InvoiceController {

    @Autowired
    private InvoiceService invoiceService;

    @PostMapping("/{tripId}/generate")
    @PreAuthorize("hasAuthority('ROLE_USER')") // Organizer
    public ResponseEntity<?> generateInvoice(@PathVariable Long tripId) {
        com.tripmate.dto.InvoiceDTO invoice = invoiceService.generateInvoiceDTO(tripId);
        return ResponseEntity.ok(invoice);
    }

    @PostMapping("/{invoiceId}/mail")
    @PreAuthorize("hasAuthority('ROLE_USER')")
    public ResponseEntity<?> mailInvoice(@PathVariable Long invoiceId) {
        invoiceService.mailInvoice(invoiceId);
        return ResponseEntity.ok("Invoice mailed successfully");
    }

    @GetMapping("/trip/{tripId}")
    public ResponseEntity<?> getInvoiceByTripId(@PathVariable Long tripId) {
        com.tripmate.dto.InvoiceDTO invoice = invoiceService.getInvoiceDTOByTripId(tripId);
        return ResponseEntity.ok(invoice);
    }

    @PostMapping("/{invoiceId}/mail/{userId}")
    @PreAuthorize("hasAuthority('ROLE_USER')")
    public ResponseEntity<?> mailInvoiceToUser(@PathVariable Long invoiceId, @PathVariable Long userId) {
        invoiceService.mailInvoiceToUser(invoiceId, userId);
        return ResponseEntity.ok("Invoice mailed to user successfully");
    }

    @PostMapping("/pay/{splitId}")
    @PreAuthorize("hasAuthority('ROLE_USER')")
    public ResponseEntity<?> paySplit(@PathVariable Long splitId) {
        try {
            invoiceService.markSplitAsPaid(splitId);
            return ResponseEntity.ok("Payment successful");
        } catch (Exception e) {
            e.printStackTrace(); // Print stack trace to backend console
            return ResponseEntity.status(500).body("Payment failed: " + e.getMessage());
        }
    }

    @Autowired
    private com.tripmate.service.PdfService pdfService;

    @GetMapping("/trip/{tripId}/pdf")
    public ResponseEntity<?> getInvoicePdf(@PathVariable Long tripId) {
        com.tripmate.entity.Invoice invoice = invoiceService.getInvoiceByTripId(tripId);
        if (invoice == null) {
            return ResponseEntity.notFound().build();
        }

        java.io.ByteArrayInputStream bis = pdfService.generateInvoicePdf(invoice);

        org.springframework.http.HttpHeaders headers = new org.springframework.http.HttpHeaders();
        headers.add("Content-Disposition", "attachment; filename=invoice_" + tripId + ".pdf");

        return ResponseEntity.ok()
                .headers(headers)
                .contentType(org.springframework.http.MediaType.APPLICATION_PDF)
                .body(new org.springframework.core.io.InputStreamResource(bis));
    }
}
