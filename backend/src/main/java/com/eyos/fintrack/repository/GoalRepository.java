package com.eyos.fintrack.repository;

import com.eyos.fintrack.entity.Goal;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GoalRepository extends JpaRepository<Goal, Long> {

    List<Goal> findByUserIdOrderByIdAsc(Long userId);

    // Looks up by id AND owner, so one user can never touch another user's goal
    Optional<Goal> findByIdAndUserId(Long id, Long userId);
}