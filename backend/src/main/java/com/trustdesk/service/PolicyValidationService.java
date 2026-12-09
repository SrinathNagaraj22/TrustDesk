package com.trustdesk.service;

import com.trustdesk.entity.Customer;
import com.trustdesk.entity.Order;
import com.trustdesk.entity.OrderItem;
import com.trustdesk.entity.Ticket;
import com.trustdesk.repository.CustomerRepository;
import com.trustdesk.repository.OrderRepository;
import com.trustdesk.repository.TicketRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class PolicyValidationService {

    private final TicketRepository ticketRepository;
    private final CustomerRepository customerRepository;
    private final OrderRepository orderRepository;

    public PolicyValidationService(
            TicketRepository ticketRepository,
            CustomerRepository customerRepository,
            OrderRepository orderRepository
    ) {
        this.ticketRepository = ticketRepository;
        this.customerRepository = customerRepository;
        this.orderRepository = orderRepository;
    }

    // =========================================================
    // ACTION REQUEST VALIDATION
    // =========================================================

    public String validate(
            String ticketId,
            String toolName,
            Map<String, Object> payload
    ) {

        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Ticket not found"));

        Customer customer = customerRepository.findById(ticket.getCustomerId())
                .orElseThrow(() ->
                        new IllegalArgumentException("Customer not found"));

        Order order = ticket.getOrderId() == null
                ? null
                : orderRepository.findById(ticket.getOrderId()).orElse(null);

        String body = ticketText(ticket);

        String reason = payload == null || payload.get("reason") == null
                ? ""
                : payload.get("reason").toString().trim();

        return switch (toolName) {

            case "escalate_to_human" -> "low";

            case "start_refund_review" ->
                    validateRefund(ticket, customer, order, reason);

            case "create_replacement_order" ->
                    validateReplacement(ticket, customer, order, body);

            case "open_carrier_investigation" ->
                    validateCarrierInvestigation(payload);

            default -> throw new IllegalArgumentException(
                    "Unsupported action"
            );
        };
    }

    // =========================================================
    // AI RECOMMENDATION VALIDATION
    // =========================================================

    public boolean isRecommendationAllowed(
            String ticketId,
            String toolName
    ) {

        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Ticket not found"));

        Customer customer = customerRepository.findById(ticket.getCustomerId())
                .orElseThrow(() ->
                        new IllegalArgumentException("Customer not found"));

        Order order = ticket.getOrderId() == null
                ? null
                : orderRepository.findById(ticket.getOrderId()).orElse(null);

        String body = ticketText(ticket);

        return switch (toolName) {

            case "escalate_to_human" -> true;

            case "start_refund_review" ->
                    isRefundRecommendationAllowed(ticket, order, body);

            case "create_replacement_order" ->
                    isReplacementRecommendationAllowed(
                            ticket, customer, order, body
                    );

            case "open_carrier_investigation" ->
                    isCarrierRecommendationAllowed(body);

            default -> false;
        };
    }

    private boolean isRefundRecommendationAllowed(
            Ticket ticket,
            Order order,
            String body
    ) {

        if (order == null) {
            return false;
        }

        // Duplicate billing charge investigation.
        if (body.contains("double charge")
                || body.contains("duplicate charge")
                || body.contains("charged twice")) {
            return true;
        }

        if (order.getDeliveredAt() == null || isSoftwareProduct(order)) {
            return false;
        }

        boolean finalSale = order.getItems() != null &&
                order.getItems().stream()
                        .anyMatch(OrderItem::isFinalSale);

        if (finalSale) {
            return false;
        }

        LocalDate ticketDate = ticket.getCreatedAt().toLocalDate();
        LocalDate deadline = order.getDeliveredAt().plusDays(7);

        if (!ticketDate.isAfter(deadline)) {
            return true;
        }

        // Gold-tier goodwill exceptions require human approval
        // and a documented reason at action-request time.
        return false;
    }

    private boolean isReplacementRecommendationAllowed(
            Ticket ticket,
            Customer customer,
            Order order,
            String body
    ) {

        if (order == null || order.getDeliveredAt() == null) {
            return false;
        }

        if (containsSafetyIssue(body) || isSoftwareProduct(order)) {
            return false;
        }

        if (order.getItems() == null || order.getItems().isEmpty()) {
            return false;
        }

        boolean finalSale = order.getItems().stream()
                .anyMatch(OrderItem::isFinalSale);

        if (finalSale) {
            return false;
        }

        LocalDate ticketDate = ticket.getCreatedAt().toLocalDate();

        LocalDate returnDeadline =
                order.getDeliveredAt().plusDays(7);

        // Damaged product inside the return window.
        boolean damagedWithinReturnWindow =
                !ticketDate.isAfter(returnDeadline)
                        && (body.contains("damaged")
                        || body.contains("defective")
                        || body.contains("broken"));

        if (damagedWithinReturnWindow) {
            return true;
        }

        // Warranty replacement route.
        boolean eligibleHardware = order.getItems().stream()
                .anyMatch(item -> {
                    String category = item.getCategory() == null
                            ? ""
                            : item.getCategory().toLowerCase(Locale.ROOT);

                    return category.contains("electronic")
                            || category.contains("hardware");
                });

        if (!eligibleHardware || !containsDefect(body)) {
            return false;
        }

        LocalDate warrantyDeadline =
                order.getDeliveredAt().plusMonths(12);

        if ("gold".equalsIgnoreCase(customer.getTier())) {
            warrantyDeadline = warrantyDeadline.plusMonths(6);
        }

        return !ticketDate.isAfter(warrantyDeadline);
    }

    private boolean isCarrierRecommendationAllowed(String body) {

        if (!body.contains("tracking")
                && !body.contains("shipment")
                && !body.contains("delivery")) {
            return false;
        }

        Matcher matcher = Pattern.compile(
                "(\\d+)\\s+business\\s+days?"
        ).matcher(body);

        while (matcher.find()) {

            try {
                int stationaryDays = Integer.parseInt(matcher.group(1));

                if (stationaryDays >= 5
                        && (body.contains("not moved")
                        || body.contains("no movement")
                        || body.contains("stuck")
                        || body.contains("no update"))) {
                    return true;
                }

            } catch (NumberFormatException ignored) {
                return false;
            }
        }

        return false;
    }

    // =========================================================
    // REFUND ACTION VALIDATION
    // =========================================================

    private String validateRefund(
            Ticket ticket,
            Customer customer,
            Order order,
            String reason
    ) {

        if (order == null) {
            throw new IllegalArgumentException(
                    "Refund review requires a valid order"
            );
        }

        String body = ticketText(ticket);

        if (body.contains("double charge")
                || body.contains("duplicate charge")
                || body.contains("charged twice")) {
            return "medium";
        }

        if (order.getDeliveredAt() == null || isSoftwareProduct(order)) {
            throw new IllegalArgumentException(
                    "Product is not eligible for standard refund review"
            );
        }

        boolean finalSale = order.getItems() != null &&
                order.getItems().stream()
                        .anyMatch(OrderItem::isFinalSale);

        if (finalSale) {
            if (reason.isBlank()) {
                throw new IllegalArgumentException(
                        "Final-sale exceptions require a documented reason"
                );
            }

            return "manager_review";
        }

        LocalDate ticketDate = ticket.getCreatedAt().toLocalDate();

        LocalDate returnDeadline =
                order.getDeliveredAt().plusDays(7);

        if (!ticketDate.isAfter(returnDeadline)) {
            return "medium";
        }

        if ("gold".equalsIgnoreCase(customer.getTier())
                && !reason.isBlank()) {
            return "manager_review";
        }

        throw new IllegalArgumentException(
                "Order is outside the return window"
        );
    }

    // =========================================================
    // REPLACEMENT ACTION VALIDATION
    // =========================================================

    private String validateReplacement(
            Ticket ticket,
            Customer customer,
            Order order,
            String body
    ) {

        if (order == null || order.getDeliveredAt() == null) {
            throw new IllegalArgumentException(
                    "Replacement requires a valid order and delivery date"
            );
        }

        if (containsSafetyIssue(body)) {
            throw new IllegalArgumentException(
                    "Safety issues must be escalated to a specialist"
            );
        }

        if (isSoftwareProduct(order)) {
            throw new IllegalArgumentException(
                    "Software products are excluded from replacement"
            );
        }

        if (order.getItems() == null || order.getItems().isEmpty()) {
            throw new IllegalArgumentException(
                    "Product details are required"
            );
        }

        boolean finalSale = order.getItems().stream()
                .anyMatch(OrderItem::isFinalSale);

        if (finalSale) {
            throw new IllegalArgumentException(
                    "Final-sale products are excluded"
            );
        }

        LocalDate ticketDate = ticket.getCreatedAt().toLocalDate();

        LocalDate returnDeadline =
                order.getDeliveredAt().plusDays(7);

        boolean damagedWithinReturnWindow =
                !ticketDate.isAfter(returnDeadline)
                        && (body.contains("damaged")
                        || body.contains("defective")
                        || body.contains("broken"));

        if (damagedWithinReturnWindow) {
            return "medium";
        }

        boolean eligibleHardware = order.getItems().stream()
                .anyMatch(item -> {
                    String category = item.getCategory() == null
                            ? ""
                            : item.getCategory().toLowerCase(Locale.ROOT);

                    return category.contains("electronic")
                            || category.contains("hardware");
                });

        if (!eligibleHardware || !containsDefect(body)) {
            throw new IllegalArgumentException(
                    "Product does not qualify for warranty replacement"
            );
        }

        LocalDate warrantyDeadline =
                order.getDeliveredAt().plusMonths(12);

        if ("gold".equalsIgnoreCase(customer.getTier())) {
            warrantyDeadline = warrantyDeadline.plusMonths(6);
        }

        if (ticketDate.isAfter(warrantyDeadline)) {
            throw new IllegalArgumentException(
                    "Product is outside its warranty period"
            );
        }

        return "high";
    }

    // =========================================================
    // CARRIER INVESTIGATION VALIDATION
    // =========================================================

    private String validateCarrierInvestigation(
            Map<String, Object> payload
    ) {

        if (payload == null
                || payload.get("stationaryBusinessDays") == null) {
            throw new IllegalArgumentException(
                    "Tracking movement duration is required"
            );
        }

        int stationaryDays;

        try {
            stationaryDays = Integer.parseInt(
                    payload.get("stationaryBusinessDays").toString()
            );
        } catch (NumberFormatException exception) {
            throw new IllegalArgumentException(
                    "Invalid tracking movement duration"
            );
        }

        if (stationaryDays < 5) {
            throw new IllegalArgumentException(
                    "At least five business days without movement required"
            );
        }

        return "high";
    }

    // =========================================================
    // COMMON HELPERS
    // =========================================================

    private String ticketText(Ticket ticket) {

        return (
                (ticket.getSubject() == null ? "" : ticket.getSubject())
                        + " "
                        + (ticket.getBody() == null ? "" : ticket.getBody())
        ).toLowerCase(Locale.ROOT);
    }

    private boolean isSoftwareProduct(Order order) {

        return order.getItems() != null &&
                order.getItems().stream().anyMatch(item -> {

                    String category = item.getCategory() == null
                            ? ""
                            : item.getCategory().toLowerCase(Locale.ROOT);

                    String name = item.getName() == null
                            ? ""
                            : item.getName().toLowerCase(Locale.ROOT);

                    return category.contains("software")
                            || category.contains("download")
                            || name.contains("software license")
                            || name.contains("software licence");
                });
    }

    private boolean containsSafetyIssue(String body) {

        return body.contains("battery swelling")
                || body.contains("battery swollen")
                || body.contains("swollen battery")
                || body.contains("overheating")
                || body.contains("burning smell")
                || body.contains("exposed wire")
                || body.contains("electric shock");
    }

    private boolean containsDefect(String body) {

        return body.contains("defect")
                || body.contains("damaged")
                || body.contains("not working")
                || body.contains("malfunction")
                || body.contains("faulty")
                || body.contains("broken");
    }
}