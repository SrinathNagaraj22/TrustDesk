package com.trustdesk.repository;

import com.trustdesk.entity.ToolActionRequest;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ToolActionRequestRepository
        extends JpaRepository<ToolActionRequest, Long> {

    Optional<ToolActionRequest> findByIdempotencyKey(String idempotencyKey);

    List<ToolActionRequest> findByTicketIdOrderByCreatedAtDesc(
            String ticketId
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT a FROM ToolActionRequest a WHERE a.actionId = :id")
    Optional<ToolActionRequest> findByIdForUpdate(@Param("id") Long id);
    List<ToolActionRequest> findAllByOrderByCreatedAtDesc();
}