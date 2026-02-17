package com.tripmate.dto;

import com.tripmate.entity.TripRequest.RequestStatus;

import java.time.LocalDateTime;

public class TripRequestDTO {
    private Long id;
    private Long tripId;
    private String destinationName;
    private Long userId;
    private String userName;
    private String userEmail;
    private String message;
    private RequestStatus status;
    private LocalDateTime createdAt;

    // Additional Trip Details for UI
    private java.time.LocalDate startDate;
    private java.time.LocalDate endDate;
    private Double budget;
    private String organizerName;

    private String paymentStatus;
    private Double paidAmount;
    private java.time.LocalDateTime bookingsFinalizedAt;
    private boolean hasReviewed;
    private String cancelledBy;
    private String tripStatus;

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

    public String getDestinationName() {
        return destinationName;
    }

    public void setDestinationName(String destinationName) {
        this.destinationName = destinationName;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getUserName() {
        return userName;
    }

    public void setUserName(String userName) {
        this.userName = userName;
    }

    public String getUserEmail() {
        return userEmail;
    }

    public void setUserEmail(String userEmail) {
        this.userEmail = userEmail;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public RequestStatus getStatus() {
        return status;
    }

    public void setStatus(RequestStatus status) {
        this.status = status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public java.time.LocalDate getStartDate() {
        return startDate;
    }

    public void setStartDate(java.time.LocalDate startDate) {
        this.startDate = startDate;
    }

    public java.time.LocalDate getEndDate() {
        return endDate;
    }

    public void setEndDate(java.time.LocalDate endDate) {
        this.endDate = endDate;
    }

    public Double getBudget() {
        return budget;
    }

    public void setBudget(Double budget) {
        this.budget = budget;
    }

    public String getOrganizerName() {
        return organizerName;
    }

    public void setOrganizerName(String organizerName) {
        this.organizerName = organizerName;
    }

    public String getPaymentStatus() {
        return paymentStatus;
    }

    public void setPaymentStatus(String paymentStatus) {
        this.paymentStatus = paymentStatus;
    }

    public Double getPaidAmount() {
        return paidAmount;
    }

    public void setPaidAmount(Double paidAmount) {
        this.paidAmount = paidAmount;
    }

    public java.time.LocalDateTime getBookingsFinalizedAt() {
        return bookingsFinalizedAt;
    }

    public void setBookingsFinalizedAt(java.time.LocalDateTime bookingsFinalizedAt) {
        this.bookingsFinalizedAt = bookingsFinalizedAt;
    }

    public boolean isHasReviewed() {
        return hasReviewed;
    }

    public void setHasReviewed(boolean hasReviewed) {
        this.hasReviewed = hasReviewed;
    }

    public String getCancelledBy() {
        return cancelledBy;
    }

    public void setCancelledBy(String cancelledBy) {
        this.cancelledBy = cancelledBy;
    }

    public String getTripStatus() {
        return tripStatus;
    }

    public void setTripStatus(String tripStatus) {
        this.tripStatus = tripStatus;
    }

    private boolean hasAnyPayment;

    public boolean isHasAnyPayment() {
        return hasAnyPayment;
    }

    public void setHasAnyPayment(boolean hasAnyPayment) {
        this.hasAnyPayment = hasAnyPayment;
    }
}
