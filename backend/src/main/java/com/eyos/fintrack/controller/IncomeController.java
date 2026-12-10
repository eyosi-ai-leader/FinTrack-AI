package com.eyos.fintrack.controller;

import com.eyos.fintrack.dto.IncomeRequest;
import com.eyos.fintrack.dto.IncomeResponse;
import com.eyos.fintrack.service.IncomeService;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/income")
public class IncomeController {

    private final IncomeService incomeService;

    public IncomeController(IncomeService incomeService) {
        this.incomeService = incomeService;
    }

    // GET /api/income  or  /api/income?from=2026-12-01&to=2026-12-31
    @GetMapping
    public List<IncomeResponse> list(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(name = "from", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(name = "to", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return incomeService.list(userId(jwt), from, to);
    }

    @GetMapping("/{id}")
    public IncomeResponse get(@AuthenticationPrincipal Jwt jwt, @PathVariable("id") Long id) {
        return incomeService.get(userId(jwt), id);
    }

    @PostMapping
    public ResponseEntity<IncomeResponse> create(
            @AuthenticationPrincipal Jwt jwt, @Valid @RequestBody IncomeRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(incomeService.create(userId(jwt), request));
    }

    @PutMapping("/{id}")
    public IncomeResponse update(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable("id") Long id,
            @Valid @RequestBody IncomeRequest request) {
        return incomeService.update(userId(jwt), id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal Jwt jwt, @PathVariable("id") Long id) {
        incomeService.delete(userId(jwt), id);
        return ResponseEntity.noContent().build();
    }

    private Long userId(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }
}