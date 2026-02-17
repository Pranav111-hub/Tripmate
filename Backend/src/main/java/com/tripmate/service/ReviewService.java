package com.tripmate.service;

import com.tripmate.entity.Review;
import com.tripmate.entity.Trip;
import com.tripmate.entity.User;
import com.tripmate.repository.ReviewRepository;
import com.tripmate.repository.TripRepository;
import com.tripmate.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ReviewService {

    @Autowired
    private ReviewRepository reviewRepository;

    @Autowired
    private TripRepository tripRepository;

    @Autowired
    private UserRepository userRepository;

    @Transactional
    public Review addReview(Long tripId, Long userId, Integer rating, String comment) {
        Trip trip = tripRepository.findById(tripId)
                .orElseThrow(() -> new RuntimeException("Trip not found"));

        User reviewer = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Validation: Trip must be finalized/completed
        if (trip.getBookingsFinalizedAt() == null && trip.getStatus() != Trip.TripStatus.COMPLETED) {
            throw new RuntimeException("Cannot review a trip that is not yet finalized or completed.");
        }

        // Validation: 2 minutes delay logic
        // "once this new button is clicked after two mins... add review"
        if (trip.getBookingsFinalizedAt() != null) {
            LocalDateTime unlockTime = trip.getBookingsFinalizedAt().plusMinutes(2);
            if (LocalDateTime.now().isBefore(unlockTime)) {
                long secondsLeft = java.time.Duration.between(LocalDateTime.now(), unlockTime).getSeconds();
                throw new RuntimeException("Review functionality unlocks in " + secondsLeft + " seconds.");
            }
        }

        // Prevent duplicate reviews
        if (reviewRepository.existsByTripIdAndReviewerId(tripId, userId)) {
            throw new RuntimeException("You have already reviewed this trip.");
        }

        Review review = new Review();
        review.setTrip(trip);
        review.setReviewer(reviewer);
        review.setOrganizer(trip.getOrganizer());
        review.setRating(rating);
        review.setComment(comment);
        review.setCreatedAt(LocalDateTime.now());

        return reviewRepository.save(review);
    }

    public List<Review> getReviewsByOrganizer(Long organizerId) {
        return reviewRepository.findByOrganizerId(organizerId);
    }
}
