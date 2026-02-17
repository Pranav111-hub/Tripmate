package com.tripmate.repository;

import com.tripmate.entity.Trip;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;

@Repository
public interface TripRepository extends JpaRepository<Trip, Long> {
    List<Trip> findByOrganizerId(Long organizerId);

    @Query("SELECT t FROM Trip t WHERE t.organizer.id = :organizerId " +
            "AND t.status NOT IN ('CANCELLED', 'COMPLETED') " +
            "AND (t.startDate <= :endDate AND t.endDate >= :startDate)")
    List<Trip> findOverlappingTrips(Long organizerId, LocalDate startDate, LocalDate endDate);

    List<Trip> findByStatus(Trip.TripStatus status);

    List<Trip> findByLocationId(Long locationId);

    long countByStatusNot(Trip.TripStatus status);
}
