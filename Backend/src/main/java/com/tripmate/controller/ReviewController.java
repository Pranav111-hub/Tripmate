package com.tripmate.controller;

import com.tripmate.dto.ReviewDTO;
import com.tripmate.entity.Review;
import com.tripmate.service.ReviewService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/reviews")
public class ReviewController {

    @Autowired
    private ReviewService reviewService;

    @PostMapping
    public ResponseEntity<?> addReview(@RequestBody ReviewDTO reviewDTO) {
        Review review = reviewService.addReview(
                reviewDTO.getTripId(),
                reviewDTO.getUserId(),
                reviewDTO.getRating(),
                reviewDTO.getComment());
        return ResponseEntity.ok("Review added successfully");
    }

    @GetMapping("/organizer/{organizerId}")
    public ResponseEntity<List<ReviewDTO>> getOrganizerReviews(@PathVariable Long organizerId) {
        List<Review> reviews = reviewService.getReviewsByOrganizer(organizerId);
        List<ReviewDTO> dtos = reviews.stream().map(r -> {
            ReviewDTO dto = new ReviewDTO();
            dto.setId(r.getId());
            dto.setTripId(r.getTrip().getId());
            dto.setUserId(r.getReviewer().getId());
            dto.setOrganizerId(r.getOrganizer().getId());
            dto.setRating(r.getRating());
            dto.setComment(r.getComment());
            dto.setCreatedAt(r.getCreatedAt());
            return dto;
        }).collect(Collectors.toList());

        return ResponseEntity.ok(dtos);
    }
}
