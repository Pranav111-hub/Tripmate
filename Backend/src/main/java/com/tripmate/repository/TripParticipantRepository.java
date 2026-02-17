package com.tripmate.repository;

import com.tripmate.entity.TripParticipant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface TripParticipantRepository extends JpaRepository<TripParticipant, Long> {
    List<TripParticipant> findByTripId(Long tripId);

    List<TripParticipant> findByUserId(Long userId);

    void deleteByTripId(Long tripId);

    boolean existsByTripIdAndUserId(Long tripId, Long userId);

    java.util.Optional<TripParticipant> findByTripIdAndUserId(Long tripId, Long userId);
}
