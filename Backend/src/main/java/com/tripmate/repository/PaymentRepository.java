package com.tripmate.repository;

import com.tripmate.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, Long> {
    List<Payment> findByTripId(Long tripId);

    List<Payment> findByUserId(Long userId);

    void deleteByTripId(Long tripId);

    @org.springframework.data.jpa.repository.Query("SELECT COALESCE(SUM(p.amount), 0) FROM Payment p WHERE p.trip.id = :tripId AND p.user.id = :userId AND p.status <> 'REFUNDED'")
    Double sumAmountByTripIdAndUserId(@org.springframework.data.repository.query.Param("tripId") Long tripId,
            @org.springframework.data.repository.query.Param("userId") Long userId);
}
