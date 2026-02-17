package com.tripmate.dto;

import lombok.Data;
import java.time.LocalDate;

@Data
public class BookingDTO {
    private Long id;
    private String type; // HOTEL or SIGHTSEEING
    private String name;
    private String locationName;
    private LocalDate dateFrom; // checkIn or visitDate
    private LocalDate dateTo; // checkOut (null for sightseeing)
    private Double cost;
    private String status; // PAID or PENDING
    private boolean canDelete;
}
