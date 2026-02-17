package com.tripmate.dto;

import com.tripmate.entity.Trip.TripStatus;
import lombok.Data;
import java.time.LocalDate;

@Data
public class TripDTO {
    private Long id;
    private Long organizerId;
    private String organizerName;
    private Long locationId;
    private String locationName;
    private String imageUrl;
    private LocalDate startDate;
    private LocalDate endDate;
    private Double budget;
    private Integer requiredPersons;
    private TripStatus status;
    private java.time.LocalDateTime createdAt;
}
