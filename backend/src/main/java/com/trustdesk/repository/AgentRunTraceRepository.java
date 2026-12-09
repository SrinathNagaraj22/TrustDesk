package com.trustdesk.repository;

import com.trustdesk.entity.AgentRunTrace;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface AgentRunTraceRepository
        extends JpaRepository<AgentRunTrace, UUID> {

    List<AgentRunTrace> findAllByOrderByCreatedAtDesc();

    List<AgentRunTrace> findByTicketIdOrderByCreatedAtDesc(
            String ticketId
    );
}