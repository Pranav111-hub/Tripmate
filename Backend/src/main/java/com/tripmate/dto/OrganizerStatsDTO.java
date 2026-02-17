package com.tripmate.dto;

import lombok.Data;
import java.util.List;

@Data
public class OrganizerStatsDTO {
    private Long organizerId;
    private String organizerName;
    private int totalTrips;
    private double avgRating;
    private List<ReviewDTO> reviews;

    @Data
    public static class ReviewDTO {
        private String reviewerName;
        private int rating;
        private String comment;
        private java.time.LocalDateTime date;
    }
}
