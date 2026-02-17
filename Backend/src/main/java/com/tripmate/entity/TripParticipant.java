package com.tripmate.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "trip_participants")
public class TripParticipant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "trip_id", nullable = false)
    private Trip trip;

    @ManyToOne
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    // Status can be used to track if they are still in the trip or left
    private boolean isActive = true;

    private java.time.LocalDateTime joinedAt;

    public TripParticipant() {
    }

    public TripParticipant(Long id, Trip trip, User user, boolean isActive, java.time.LocalDateTime joinedAt) {
        this.id = id;
        this.trip = trip;
        this.user = user;
        this.isActive = isActive;
        this.joinedAt = joinedAt;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Trip getTrip() {
        return trip;
    }

    public void setTrip(Trip trip) {
        this.trip = trip;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public boolean isActive() {
        return isActive;
    }

    public void setActive(boolean active) {
        isActive = active;
    }

    public java.time.LocalDateTime getJoinedAt() {
        return joinedAt;
    }

    public void setJoinedAt(java.time.LocalDateTime joinedAt) {
        this.joinedAt = joinedAt;
    }
}
