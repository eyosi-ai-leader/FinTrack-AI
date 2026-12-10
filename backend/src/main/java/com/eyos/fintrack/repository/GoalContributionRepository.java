package com.eyos.fintrack.repository;

import com.eyos.fintrack.entity.GoalContribution;
import java.math.BigDecimal;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface GoalContributionRepository extends JpaRepository<GoalContribution, Long> {

    // Money saved in a goal = all adds minus all withdrawals. Returns null when there are none.
    @Query("select sum(c.amount) from GoalContribution c where c.goalId = :goalId")
    BigDecimal sumByGoalId(@Param("goalId") Long goalId);

    // Used when a goal is deleted
    @Modifying
    @Query("delete from GoalContribution c where c.goalId = :goalId")
    void deleteByGoalId(@Param("goalId") Long goalId);
}