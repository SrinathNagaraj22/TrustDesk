package com.trustdesk.repository;

import com.trustdesk.entity.DraftReply;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DraftReplyRepository
        extends JpaRepository<DraftReply, Long> {

    List<DraftReply> findByTicketIdOrderByCreatedAtDesc(String ticketId);
}