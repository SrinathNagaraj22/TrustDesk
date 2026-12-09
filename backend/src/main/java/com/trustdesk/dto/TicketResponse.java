package com.trustdesk.dto;

import java.time.OffsetDateTime;

public class TicketResponse {

    private String ticketId;
    private String customerId;
    private String orderId;
    private String channel;
    private String subject;
    private String body;
    private OffsetDateTime createdAt;
    private String status;
    private CustomerResponse customer;
    private OrderResponse order;

    public TicketResponse(
            String ticketId,
            String customerId,
            String orderId,
            String channel,
            String subject,
            String body,
            OffsetDateTime createdAt,
            String status,
            CustomerResponse customer,
            OrderResponse order
    ) {
        this.ticketId = ticketId;
        this.customerId = customerId;
        this.orderId = orderId;
        this.channel = channel;
        this.subject = subject;
        this.body = body;
        this.createdAt = createdAt;
        this.status = status;
        this.customer = customer;
        this.order = order;
    }

    public String getTicketId() {
        return ticketId;
    }

    public String getCustomerId() {
        return customerId;
    }

    public String getOrderId() {
        return orderId;
    }

    public String getChannel() {
        return channel;
    }

    public String getSubject() {
        return subject;
    }

    public String getBody() {
        return body;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public String getStatus() {
        return status;
    }

    public CustomerResponse getCustomer() {
        return customer;
    }

    public OrderResponse getOrder() {
        return order;
    }
}