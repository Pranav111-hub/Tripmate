package com.tripmate.repository;

import com.tripmate.entity.Invoice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface InvoiceRepository extends JpaRepository<Invoice, Long> {
    Optional<Invoice> findByTripId(Long tripId);

    void deleteByTripId(Long tripId);
}
