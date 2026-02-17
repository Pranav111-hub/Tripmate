package com.tripmate.repository;

import com.tripmate.entity.InvoiceSplit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface InvoiceSplitRepository extends JpaRepository<InvoiceSplit, Long> {
    List<InvoiceSplit> findByInvoiceId(Long invoiceId);

    List<InvoiceSplit> findByUserId(Long userId);

    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.transaction.annotation.Transactional
    void deleteByInvoiceId(Long invoiceId);

    // Find Query for Payment Status logic
    java.util.Optional<InvoiceSplit> findByInvoice_Trip_IdAndUserId(Long tripId, Long userId);

    // Add missing method for Admin Refund Logic
    List<InvoiceSplit> findByInvoice_Trip_Id(Long tripId);
}
