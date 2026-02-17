package com.tripmate.controller;

import com.tripmate.dto.OrganizerStatsDTO;
import com.tripmate.entity.Review;
import com.tripmate.entity.Trip;
import com.tripmate.repository.ReviewRepository;
import com.tripmate.repository.TripRepository;
import com.tripmate.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/users")
public class UserController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ReviewRepository reviewRepository;

    @Autowired
    private TripRepository tripRepository;

    @GetMapping("/{userId}/stats")
    public ResponseEntity<?> getOrganizerStats(@PathVariable Long userId) {
        // Check if user exists
        com.tripmate.entity.User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // 1. Get Total Trips
        List<Trip> trips = tripRepository.findByOrganizerId(userId).stream()
                .filter(t -> t.getStatus() != Trip.TripStatus.CANCELLED)
                .collect(Collectors.toList());
        int totalTrips = trips.size();

        // 2. Get Reviews
        List<Review> reviews = reviewRepository.findByOrganizerId(userId);

        // 3. Calc Avg
        double avg = reviews.stream().mapToInt(Review::getRating).average().orElse(0.0);

        // 4. Build DTO
        OrganizerStatsDTO stats = new OrganizerStatsDTO();
        stats.setOrganizerId(user.getId());
        stats.setOrganizerName(user.getName());
        stats.setTotalTrips(totalTrips);
        stats.setAvgRating(Math.round(avg * 10.0) / 10.0); // 1 decimal place

        List<OrganizerStatsDTO.ReviewDTO> reviewDTOs = reviews.stream().map(r -> {
            OrganizerStatsDTO.ReviewDTO dto = new OrganizerStatsDTO.ReviewDTO();
            dto.setReviewerName(r.getReviewer().getName());
            dto.setRating(r.getRating());
            dto.setComment(r.getComment());
            dto.setDate(r.getCreatedAt());
            return dto;
        }).collect(Collectors.toList());

        stats.setReviews(reviewDTOs);

        return ResponseEntity.ok(stats);

    }

    @Autowired
    private com.tripmate.repository.TripParticipantRepository tripParticipantRepository;

    @GetMapping("/{userId}/dashboard-stats")
    public ResponseEntity<?> getUserDashboardStats(@PathVariable Long userId) {
        // 1. Get Organised Trips
        List<Trip> organizedTrips = tripRepository.findByOrganizerId(userId);

        // 2. Get Joined Trips
        List<Trip> joinedTrips = tripParticipantRepository.findByUserId(userId).stream()
                .map(com.tripmate.entity.TripParticipant::getTrip)
                .collect(Collectors.toList());

        // 3. Merge Unique
        java.util.Set<Trip> allTrips = new java.util.HashSet<>(organizedTrips);
        allTrips.addAll(joinedTrips);

        // 4. Calculate Stats
        long completedCount = allTrips.stream()
                .filter(t -> t.getStatus() == Trip.TripStatus.COMPLETED)
                .count();

        long upcomingCount = allTrips.stream()
                .filter(t -> t.getStatus() != Trip.TripStatus.COMPLETED && t.getStatus() != Trip.TripStatus.CANCELLED)
                .count();

        // 5. Travelled With (Only from COMPLETED trips)
        java.util.Set<Long> uniqueFellowTravelers = new java.util.HashSet<>();
        allTrips.stream()
                .filter(t -> t.getStatus() == Trip.TripStatus.COMPLETED)
                .forEach(trip -> {
                    // Add Organizer (if not self)
                    if (!trip.getOrganizer().getId().equals(userId)) {
                        uniqueFellowTravelers.add(trip.getOrganizer().getId());
                    }
                    // Add Participants (if not self)
                    tripParticipantRepository.findByTripId(trip.getId()).forEach(p -> {
                        if (!p.getUser().getId().equals(userId)) {
                            uniqueFellowTravelers.add(p.getUser().getId());
                        }
                    });
                });

        com.tripmate.dto.UserDashboardStatsDTO stats = new com.tripmate.dto.UserDashboardStatsDTO();
        stats.setCompletedTrips((int) completedCount);
        stats.setUpcomingTrips((int) upcomingCount);
        stats.setTravelledWithValues(uniqueFellowTravelers.size());

        return ResponseEntity.ok(stats);
    }
}
