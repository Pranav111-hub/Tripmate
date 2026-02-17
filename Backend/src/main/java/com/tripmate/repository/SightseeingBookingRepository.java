package com.tripmate.repository;

import com.tripmate.entity.SightseeingBooking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface SightseeingBookingRepository extends JpaRepository<SightseeingBooking, Long> {
    List<SightseeingBooking> findByTripId(Long tripId);

    void deleteByTripId(Long tripId);
}
