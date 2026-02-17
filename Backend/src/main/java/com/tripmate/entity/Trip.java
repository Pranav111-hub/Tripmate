package com.tripmate.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;

@Entity
@Table(name = "trips")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Trip {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "organizer_id", nullable = false)
    private User organizer;

    @ManyToOne
    @JoinColumn(name = "location_id", nullable = false)
    private Location location;

    @Column(nullable = false)
    private LocalDate startDate;

    @Column(nullable = false)
    private LocalDate endDate;

    @Column(nullable = false)
    private Double budget;

    @Column(nullable = false)
    private Integer requiredPersons;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, columnDefinition = "VARCHAR(255)")
    private TripStatus status;

    @Column(name = "created_at")
    private java.time.LocalDateTime createdAt = java.time.LocalDateTime.now();

    @Column(name = "bookings_finalized_at")
    private java.time.LocalDateTime bookingsFinalizedAt;

    @Column(name = "cancelled_by")
    private String cancelledBy;

    @Transient
    private int participantCount;

    @Transient
    private boolean isRefundInitiated;

    public enum TripStatus {
        CREATED,
        BOOKING_STARTED,
        INVOICE_GENERATED,
        INVOICE_MAILED,
        TRIP_ORGANIZED,
        CANCELLED,
        COMPLETED
    }
}
