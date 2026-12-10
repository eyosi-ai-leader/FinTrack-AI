package com.eyos.fintrack.service;

import com.eyos.fintrack.dto.ContributionRequest;
import com.eyos.fintrack.dto.GoalRequest;
import com.eyos.fintrack.dto.GoalResponse;
import com.eyos.fintrack.entity.Goal;
import com.eyos.fintrack.entity.GoalContribution;
import com.eyos.fintrack.entity.GoalStatus;
import com.eyos.fintrack.exception.BadRequestException;
import com.eyos.fintrack.exception.ResourceNotFoundException;
import com.eyos.fintrack.repository.GoalContributionRepository;
import com.eyos.fintrack.repository.GoalRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GoalService {

    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    private final GoalRepository goalRepository;
    private final GoalContributionRepository contributionRepository;

    public GoalService(GoalRepository goalRepository, GoalContributionRepository contributionRepository) {
        this.goalRepository = goalRepository;
        this.contributionRepository = contributionRepository;
    }

    @Transactional(readOnly = true)
    public List<GoalResponse> list(Long userId) {
        LocalDate today = LocalDate.now();
        return goalRepository.findByUserIdOrderByIdAsc(userId).stream()
                .map(g -> toResponse(g, today))
                .toList();
    }

    @Transactional
    public GoalResponse create(Long userId, GoalRequest request) {
        Goal goal = new Goal();
        goal.setUserId(userId);
        apply(goal, request);
        return toResponse(goalRepository.save(goal), LocalDate.now());
    }

    @Transactional
    public GoalResponse update(Long userId, Long id, GoalRequest request) {
        Goal goal = findOwned(userId, id);
        apply(goal, request);
        return toResponse(goalRepository.save(goal), LocalDate.now());
    }

    // Adds money to a goal, or withdraws it
    @Transactional
    public GoalResponse contribute(Long userId, Long id, ContributionRequest request) {
        Goal goal = findOwned(userId, id);
        boolean withdraw = Boolean.TRUE.equals(request.withdraw());

        if (withdraw && request.amount().compareTo(savedOf(goal.getId())) > 0) {
            throw new BadRequestException("You cannot withdraw more than the amount saved");
        }

        GoalContribution contribution = new GoalContribution();
        contribution.setGoalId(goal.getId());
        contribution.setAmount(withdraw ? request.amount().negate() : request.amount());
        contribution.setContributedOn(LocalDate.now());
        contributionRepository.save(contribution);

        return toResponse(goal, LocalDate.now());
    }

    @Transactional
    public void delete(Long userId, Long id) {
        Goal goal = findOwned(userId, id);
        contributionRepository.deleteByGoalId(goal.getId());
        goalRepository.delete(goal);
    }

    private Goal findOwned(Long userId, Long id) {
        return goalRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Goal not found"));
    }

    private void apply(Goal goal, GoalRequest r) {
        goal.setName(r.name().trim());
        goal.setIcon(blankToNull(r.icon()));
        goal.setTargetAmount(r.targetAmount());
        goal.setTargetDate(r.targetDate());
    }

    private String blankToNull(String text) {
        return text == null || text.isBlank() ? null : text.trim();
    }

    private BigDecimal savedOf(Long goalId) {
        BigDecimal saved = contributionRepository.sumByGoalId(goalId);
        return saved == null ? BigDecimal.ZERO : saved;
    }

    private GoalResponse toResponse(Goal g, LocalDate today) {
        BigDecimal target = g.getTargetAmount();
        BigDecimal saved = savedOf(g.getId());

        BigDecimal remaining = target.subtract(saved).max(BigDecimal.ZERO);
        BigDecimal percent = saved.multiply(HUNDRED).divide(target, 1, RoundingMode.HALF_UP)
                .min(HUNDRED);

        Long daysLeft = null;
        if (g.getTargetDate() != null) {
            daysLeft = ChronoUnit.DAYS.between(today, g.getTargetDate());
        }

        GoalStatus status;
        if (saved.compareTo(target) >= 0) {
            status = GoalStatus.COMPLETED;
        } else if (daysLeft != null && daysLeft < 0) {
            status = GoalStatus.OVERDUE;
        } else {
            status = GoalStatus.IN_PROGRESS;
        }

        // How much to save each month to reach the target on time
        BigDecimal monthlyNeeded = null;
        if (status == GoalStatus.IN_PROGRESS && daysLeft != null) {
            long months = Math.max(1, (long) Math.ceil(daysLeft / 30.0));
            monthlyNeeded = remaining.divide(BigDecimal.valueOf(months), 2, RoundingMode.HALF_UP);
        }

        return new GoalResponse(
                g.getId(),
                g.getName(),
                g.getIcon(),
                target,
                saved,
                remaining,
                percent,
                g.getTargetDate(),
                daysLeft,
                monthlyNeeded,
                status);
    }
}