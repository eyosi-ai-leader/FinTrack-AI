package com.eyos.fintrack.repository;

import com.eyos.fintrack.entity.Category;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CategoryRepository extends JpaRepository<Category, Long> {

    // The default categories (no owner) plus the user's own categories
    @Query("select c from Category c where c.userId is null or c.userId = :userId order by c.id")
    List<Category> findAvailableForUser(@Param("userId") Long userId);
}