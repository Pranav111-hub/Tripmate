package com.tripmate.repository;

import com.tripmate.entity.Review;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ReviewRepository extends JpaRepository<Review, Long> {
    List<Review> findByOrganizerId(Long organizerId);

    boolean existsByTripIdAndReviewerId(Long tripId, Long reviewerId);

    void deleteByTripId(Long tripId);
}
