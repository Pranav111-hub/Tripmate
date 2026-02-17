package com.tripmate.dto;

import lombok.Data;

@Data
public class ReviewDTO {
    private Long id;
    private Long tripId;
    private Long userId; // Reviewer
    private Long organizerId;
    private Integer rating;
    private String comment;
    private java.time.LocalDateTime createdAt;
}
