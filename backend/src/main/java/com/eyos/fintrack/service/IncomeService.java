package com.eyos.fintrack.service;

import com.eyos.fintrack.dto.IncomeRequest;
import com.eyos.fintrack.dto.IncomeResponse;
import com.eyos.fintrack.entity.Income;
import com.eyos.fintrack.entity.Recurrence;
import com.eyos.fintrack.exception.ResourceNotFoundException;
import com.eyos.fintrack.repository.IncomeRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class IncomeService {

    private final IncomeRepository incomeRepository;

    public IncomeService(IncomeRepository incomeRepository) {
        this.incomeRepository = incomeRepository;
    }

    @Transactional(readOnly = true)
    public List<IncomeResponse> list(Long userId, LocalDate from, LocalDate to) {
        boolean hasRange = from != null && to != null;
        List<Income> rows;
        if (hasRange) {
            rows = new ArrayList<>(incomeRepository
                    .findByUserIdAndIncomeDateBetweenOrderByIncomeDateDescIdDesc(userId, from, to));
            // Repeating income that started earlier still belongs to this period
            rows.addAll(incomeRepository
                    .findByUserIdAndRecurrenceNotAndIncomeDateBefore(userId, Recurrence.NONE, from));
            rows.sort(Comparator.comparing(Income::getIncomeDate).thenComparing(Income::getId).reversed());
        } else {
            rows = incomeRepository.findByUserIdOrderByIncomeDateDescIdDesc(userId);
        }
        return rows.stream()
                .map(i -> toResponse(i, hasRange
                        ? RecurrenceCalculator.amountInRange(
                                i.getAmount(), i.getRecurrence(), i.getIncomeDate(), from, to)
                        : i.getAmount()))
                .toList();
    }

    @Transactional(readOnly = true)
    public IncomeResponse get(Long userId, Long id) {
        return toResponse(findOwned(userId, id));
    }

    @Transactional
    public IncomeResponse create(Long userId, IncomeRequest request) {
        Income income = new Income();
        income.setUserId(userId);
        apply(income, request);
        return toResponse(incomeRepository.save(income));
    }

    @Transactional
    public IncomeResponse update(Long userId, Long id, IncomeRequest request) {
        Income income = findOwned(userId, id);
        apply(income, request);
        return toResponse(incomeRepository.save(income));
    }

    @Transactional
    public void delete(Long userId, Long id) {
        incomeRepository.delete(findOwned(userId, id));
    }

    private Income findOwned(Long userId, Long id) {
        return incomeRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Income not found"));
    }

    private void apply(Income income, IncomeRequest r) {
        income.setSource(r.source().trim());
        income.setAmount(r.amount());
        income.setIncomeDate(r.incomeDate());
        income.setPaymentMethod(r.paymentMethod());
        income.setRecurrence(r.recurrence() == null ? Recurrence.NONE : r.recurrence());
        String notes = r.notes();
        income.setNotes(notes == null || notes.isBlank() ? null : notes.trim());
    }

    // For a single record (get / create / update) the period amount is just the amount
    private IncomeResponse toResponse(Income i) {
        return toResponse(i, i.getAmount());
    }

    private IncomeResponse toResponse(Income i, BigDecimal periodAmount) {
        return new IncomeResponse(
                i.getId(),
                i.getSource(),
                i.getAmount(),
                i.getIncomeDate(),
                i.getPaymentMethod(),
                i.getRecurrence(),
                i.getNotes(),
                periodAmount);
    }
}