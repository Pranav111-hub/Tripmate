package com.tripmate.repository;

import com.tripmate.entity.TripRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface TripRequestRepository extends JpaRepository<TripRequest, Long> {
    List<TripRequest> findByTripId(Long tripId);

    List<TripRequest> findByUserId(Long userId);

    boolean existsByTripIdAndUserId(Long tripId, Long userId);

    void deleteByTripId(Long tripId);

    @org.springframework.data.jpa.repository.Query("SELECT r FROM TripRequest r WHERE r.trip.organizer.id = :organizerId AND r.status = :status")
    List<TripRequest> findRequestsByOrganizerAndStatus(Long organizerId,
            com.tripmate.entity.TripRequest.RequestStatus status);

    List<TripRequest> findByTripIdAndStatus(Long tripId, com.tripmate.entity.TripRequest.RequestStatus status);

    List<TripRequest> findByTrip_Organizer_IdAndStatusAndViewedByOrganizerFalse(Long organizerId,
            com.tripmate.entity.TripRequest.RequestStatus status);
}
