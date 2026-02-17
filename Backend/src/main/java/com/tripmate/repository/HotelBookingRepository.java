package com.tripmate.repository;

import com.tripmate.entity.HotelBooking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface HotelBookingRepository extends JpaRepository<HotelBooking, Long> {
    List<HotelBooking> findByTripId(Long tripId);

    void deleteByTripId(Long tripId);
}
