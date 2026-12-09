package com.trustdesk.repository;

import com.trustdesk.entity.Approval;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ApprovalRepository extends JpaRepository<Approval, Long> {

    List<Approval> findByActionIdOrderByCreatedAtDesc(Long actionId);
}