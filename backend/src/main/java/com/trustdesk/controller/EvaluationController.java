package com.trustdesk.controller;

import com.trustdesk.entity.EvalRun;
import com.trustdesk.repository.EvalRunRepository;
import com.trustdesk.service.EvaluationService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/evaluations")
public class EvaluationController {

    private final EvaluationService evaluationService;
    private final EvalRunRepository evalRunRepository;

    public EvaluationController(
            EvaluationService evaluationService,
            EvalRunRepository evalRunRepository
    ) {
        this.evaluationService = evaluationService;
        this.evalRunRepository = evalRunRepository;
    }

    @PostMapping("/run")
    public ResponseEntity<Map<String, Object>> runEvaluation()
            throws Exception {

        return ResponseEntity.accepted().body(
                evaluationService.runEvaluation()
        );
    }

    @GetMapping
    public ResponseEntity<List<EvalRun>> getAllEvaluations() {

        return ResponseEntity.ok(
                evalRunRepository.findAllByOrderByStartedAtDesc()
        );
    }

    @GetMapping("/{evalRunId}")
    public ResponseEntity<EvalRun> getEvaluation(
            @PathVariable UUID evalRunId
    ) {

        return evalRunRepository.findById(evalRunId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}