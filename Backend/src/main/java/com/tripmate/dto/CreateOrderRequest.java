package com.tripmate.dto;

import lombok.Data;

@Data
public class CreateOrderRequest {
    private Long splitId;
    private Double amount;
}
