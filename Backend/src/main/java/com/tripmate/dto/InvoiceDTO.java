package com.tripmate.dto;

import com.tripmate.entity.Invoice.InvoiceStatus;

import java.util.List;

public class InvoiceDTO {
    private Long id;
    private Long tripId;
    private String tripLocationName;
    private Double totalAmount;
    private InvoiceStatus status;
    private List<InvoiceSplitDTO> splits;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getTripId() {
        return tripId;
    }

    public void setTripId(Long tripId) {
        this.tripId = tripId;
    }

    public String getTripLocationName() {
        return tripLocationName;
    }

    public void setTripLocationName(String tripLocationName) {
        this.tripLocationName = tripLocationName;
    }

    public Double getTotalAmount() {
        return totalAmount;
    }

    public void setTotalAmount(Double totalAmount) {
        this.totalAmount = totalAmount;
    }

    public InvoiceStatus getStatus() {
        return status;
    }

    public void setStatus(InvoiceStatus status) {
        this.status = status;
    }

    private Long organizerId;

    public Long getOrganizerId() {
        return organizerId;
    }

    public void setOrganizerId(Long organizerId) {
        this.organizerId = organizerId;
    }

    public List<InvoiceSplitDTO> getSplits() {
        return splits;
    }

    public void setSplits(List<InvoiceSplitDTO> splits) {
        this.splits = splits;
    }
}
