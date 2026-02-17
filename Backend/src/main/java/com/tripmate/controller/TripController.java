package com.tripmate.controller;

import com.tripmate.dto.TripDTO;
import com.tripmate.dto.TripRequestDTO;
import com.tripmate.entity.Trip;
import com.tripmate.service.TripService;
import com.tripmate.repository.HotelRepository;
import com.tripmate.repository.LocationRepository;
import com.tripmate.repository.SightseeingRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/trips")
public class TripController {

    @Autowired
    private TripService tripService;

    @Autowired
    private HotelRepository hotelRepository;

    @Autowired
    private SightseeingRepository sightseeingRepository;

    @Autowired
    private LocationRepository locationRepository;

    @PostMapping
    @PreAuthorize("hasAuthority('ROLE_USER')")
    public ResponseEntity<?> createTrip(@RequestBody TripDTO tripDTO) {
        // Need to extract user ID from SecurityContext
        Long organizerId = tripDTO.getOrganizerId(); // Temporarily from DTO or use SecurityUtils
        // Ideal: organizerId = ((CustomUserDetails)
        // SecurityContextHolder.getContext().getAuthentication().getPrincipal()).getId();

        Trip trip = tripService.createTrip(tripDTO, organizerId);
        return ResponseEntity.ok(trip);
    }

    @GetMapping
    public ResponseEntity<List<Trip>> getAllTrips() {
        return ResponseEntity.ok(tripService.getAllTrips());
    }

    @GetMapping("/{tripId}")
    public ResponseEntity<?> getTripById(@PathVariable Long tripId) {
        return ResponseEntity.ok(tripService.getTripById(tripId));
    }

    @GetMapping("/locations")
    public ResponseEntity<?> getAllLocations() {
        return ResponseEntity.ok(locationRepository.findAll());
    }

    @GetMapping("/locations/{locationId}/hotels")
    public ResponseEntity<?> getHotelsByLocation(@PathVariable Long locationId) {
        return ResponseEntity.ok(hotelRepository.findByLocationId(locationId));
    }

    @GetMapping("/locations/{locationId}/sightseeing")
    public ResponseEntity<?> getSightseeingByLocation(@PathVariable Long locationId) {
        return ResponseEntity.ok(sightseeingRepository.findByLocationId(locationId));
    }

    @PostMapping("/{tripId}/join")
    public ResponseEntity<?> joinTrip(@PathVariable Long tripId, @RequestBody TripRequestDTO requestDTO) {
        // In real world, extract userId from token.
        // For project simplifiction/demo, assuming userId passed inDTO or we trust
        // Frontend to send it.
        // Using userId from DTO for now.
        tripService.joinTrip(tripId, requestDTO.getUserId(), requestDTO.getMessage());
        return ResponseEntity.ok("Join request sent successfully");
    }

    @GetMapping("/{tripId}/requests")
    public ResponseEntity<List<TripRequestDTO>> getTripRequests(@PathVariable Long tripId) {
        return ResponseEntity.ok(tripService.getTripRequests(tripId));
    }

    @PutMapping("/requests/{requestId}")
    public ResponseEntity<?> updateRequestStatus(@PathVariable Long requestId, @RequestBody TripRequestDTO requestDTO) {
        tripService.updateRequestStatus(requestId, requestDTO.getStatus().name());
        return ResponseEntity.ok("Request updated successfully");
    }

    @GetMapping("/{tripId}/request/status")
    public ResponseEntity<?> getUserRequestStatus(@PathVariable Long tripId, @RequestParam Long userId) {
        return ResponseEntity.ok(tripService.getTripRequestByUser(tripId, userId));
    }

    @GetMapping("/user/{userId}/requests")
    public ResponseEntity<?> getUserRequests(@PathVariable Long userId) {
        return ResponseEntity.ok(tripService.getUserRequests(userId));
    }

    @PostMapping("/{tripId}/cancel")
    public ResponseEntity<?> cancelTrip(@PathVariable Long tripId, @RequestParam Long organizerId) {
        tripService.cancelTrip(tripId, organizerId);
        return ResponseEntity.ok("Trip cancelled successfully");
    }

    @PostMapping("/{tripId}/finalize")
    public ResponseEntity<?> finalizeTrip(@PathVariable Long tripId, @RequestParam Long organizerId) {
        tripService.finalizeBookings(tripId, organizerId);
        return ResponseEntity.ok("Trip finalized successfully. No more bookings can be added.");
    }

    @PostMapping("/{tripId}/leave")
    public ResponseEntity<?> leaveTrip(@PathVariable Long tripId, @RequestParam Long userId) {
        tripService.leaveTrip(tripId, userId);
        return ResponseEntity.ok("Left trip successfully");
    }

    @GetMapping("/organizer/{organizerId}/cancelled-requests")
    public ResponseEntity<?> getCancelledRequestsForOrganizer(@PathVariable Long organizerId) {
        return ResponseEntity.ok(tripService.getCancelledRequestsForOrganizer(organizerId));
    }

    @GetMapping("/organizer/{organizerId}/alerts")
    public ResponseEntity<?> getOrganizerAlerts(@PathVariable Long organizerId) {
        return ResponseEntity.ok(tripService.getUnviewedCancelledRequests(organizerId));
    }

    @PostMapping("/organizer/alerts/{requestId}/dismiss")
    public ResponseEntity<?> dismissAlert(@PathVariable Long requestId) {
        tripService.dismissRequestAlert(requestId);
        return ResponseEntity.ok("Alert dismissed");
    }
}
