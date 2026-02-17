package com.tripmate.controller;

import com.tripmate.entity.*;
import com.tripmate.service.AdminService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasAuthority('ROLE_ADMIN')")
public class AdminController {

    @Autowired
    private AdminService adminService;

    @PostMapping(value = "/locations", consumes = "multipart/form-data")
    public ResponseEntity<?> addLocation(
            @RequestParam("name") String name,
            @RequestParam("description") String description,
            @RequestParam(value = "image", required = false) org.springframework.web.multipart.MultipartFile image) {
        return ResponseEntity.ok(adminService.addLocation(name, description, image));
    }

    @GetMapping("/locations")
    public ResponseEntity<?> getAllLocations() {
        return ResponseEntity.ok(adminService.getAllLocations());
    }

    @DeleteMapping("/locations/{id}")
    public ResponseEntity<?> deleteLocation(@PathVariable Long id) {
        try {
            adminService.deleteLocation(id);
            return ResponseEntity.ok("Location deleted successfully");
        } catch (RuntimeException e) {
            return ResponseEntity.status(409).body(e.getMessage());
        }
    }

    @DeleteMapping("/users/{id}")
    public ResponseEntity<?> deleteUser(@PathVariable Long id) {
        try {
            adminService.deleteUser(id);
            return ResponseEntity.ok("User deleted successfully");
        } catch (RuntimeException e) {
            return ResponseEntity.status(409).body(e.getMessage());
        }
    }

    @PostMapping(value = "/hotels", consumes = "multipart/form-data")
    public ResponseEntity<?> addHotel(
            @RequestParam("name") String name,
            @RequestParam("address") String address,
            @RequestParam("pricePerDay") Double pricePerDay,
            @RequestParam("locationId") Long locationId,
            @RequestParam(value = "image", required = false) org.springframework.web.multipart.MultipartFile image) {
        return ResponseEntity.ok(adminService.addHotel(name, address, pricePerDay, locationId, image));
    }

    @PostMapping(value = "/sightseeing", consumes = "multipart/form-data")
    public ResponseEntity<?> addSightseeing(
            @RequestParam("name") String name,
            @RequestParam("price") Double price,
            @RequestParam("locationId") Long locationId,
            @RequestParam(value = "image", required = false) org.springframework.web.multipart.MultipartFile image) {
        return ResponseEntity.ok(adminService.addSightseeing(name, price, locationId, image));
    }

    @GetMapping("/hotels")
    public ResponseEntity<?> getAllHotels() {
        return ResponseEntity.ok(adminService.getAllHotels());
    }

    @GetMapping("/sightseeing")
    public ResponseEntity<?> getAllSightseeing() {
        return ResponseEntity.ok(adminService.getAllSightseeing());
    }

    @DeleteMapping("/hotels/{id}")
    public ResponseEntity<?> deleteHotel(@PathVariable Long id) {
        try {
            adminService.deleteHotel(id);
            return ResponseEntity.ok("Hotel deleted successfully");
        } catch (Exception e) {
            return ResponseEntity.status(409).body("Cannot delete Hotel: It is currently used in a trip.");
        }
    }

    @DeleteMapping("/sightseeing/{id}")
    public ResponseEntity<?> deleteSightseeing(@PathVariable Long id) {
        try {
            adminService.deleteSightseeing(id);
            return ResponseEntity.ok("Sightseeing deleted successfully");
        } catch (Exception e) {
            return ResponseEntity.status(409).body("Cannot delete Sightseeing: It is currently used in a trip.");
        }
    }

    @GetMapping("/stats")
    public ResponseEntity<?> getStats() {
        return ResponseEntity.ok(adminService.getStats());
    }

    @GetMapping("/users")
    public ResponseEntity<?> getAllUsers() {
        return ResponseEntity.ok(adminService.getAllUsers());
    }

    @PutMapping("/users/{userId}/block")
    public ResponseEntity<?> toggleBlockUser(@PathVariable Long userId) {
        return ResponseEntity.ok(adminService.toggleBlockUser(userId));
    }

    @GetMapping("/trips")
    public ResponseEntity<?> getAllTrips() {
        return ResponseEntity.ok(adminService.getAllTrips());
    }

    @DeleteMapping("/trips/{tripId}")
    public ResponseEntity<?> deleteTrip(@PathVariable Long tripId) {
        adminService.deleteTrip(tripId);
        return ResponseEntity.ok("Trip deleted successfully");
    }

    @PutMapping("/trips/{tripId}/cancel")
    public ResponseEntity<?> cancelTrip(@PathVariable Long tripId) {
        adminService.cancelTrip(tripId);
        return ResponseEntity.ok("Trip cancelled successfully");
    }
}
