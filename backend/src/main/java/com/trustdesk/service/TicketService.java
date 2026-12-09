package com.trustdesk.service;

import com.trustdesk.dto.CustomerResponse;
import com.trustdesk.dto.OrderResponse;
import com.trustdesk.dto.TicketResponse;
import com.trustdesk.entity.Customer;
import com.trustdesk.entity.Order;
import com.trustdesk.entity.Ticket;
import com.trustdesk.repository.CustomerRepository;
import com.trustdesk.repository.OrderRepository;
import com.trustdesk.repository.TicketRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class TicketService {

    private final TicketRepository ticketRepository;
    private final CustomerRepository customerRepository;
    private final OrderRepository orderRepository;

    public TicketService(
            TicketRepository ticketRepository,
            CustomerRepository customerRepository,
            OrderRepository orderRepository
    ) {
        this.ticketRepository = ticketRepository;
        this.customerRepository = customerRepository;
        this.orderRepository = orderRepository;
    }

    public List<TicketResponse> getAllTickets() {
        return ticketRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public TicketResponse getTicket(String ticketId) {
        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Ticket not found: " + ticketId));

        return toResponse(ticket);
    }

    private TicketResponse toResponse(Ticket ticket) {

        Customer customer = customerRepository
                .findById(ticket.getCustomerId())
                .orElse(null);

        Order order = ticket.getOrderId() == null
                ? null
                : orderRepository.findById(ticket.getOrderId()).orElse(null);

        CustomerResponse customerResponse = customer == null
                ? null
                : new CustomerResponse(
                customer.getCustomerId(),
                customer.getName(),
                customer.getEmail(),
                customer.getTier(),
                customer.getCountry(),
                customer.getCreatedAt(),
                customer.isVerified(),
                customer.getTags()
        );

        OrderResponse orderResponse = order == null
                ? null
                : new OrderResponse(
                order.getOrderId(),
                order.getCustomerId(),
                order.getStatus(),
                order.getPlacedAt(),
                order.getDeliveredAt(),
                order.getEligibleReturnUntil(),
                order.getTotal(),
                order.getCurrency(),
                order.getPaymentStatus(),
                order.getTrackingNumber(),
                order.getItems()
        );

        return new TicketResponse(
                ticket.getTicketId(),
                ticket.getCustomerId(),
                ticket.getOrderId(),
                ticket.getChannel(),
                ticket.getSubject(),
                ticket.getBody(),
                ticket.getCreatedAt(),
                ticket.getStatus(),
                customerResponse,
                orderResponse
        );
    }
}