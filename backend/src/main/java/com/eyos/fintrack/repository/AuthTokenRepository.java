package com.eyos.fintrack.repository;

import com.eyos.fintrack.entity.AuthToken;
import com.eyos.fintrack.entity.TokenType;
import java.time.LocalDateTime;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AuthTokenRepository extends JpaRepository<AuthToken, Long> {

    Optional<AuthToken> findByTokenHash(String tokenHash);

    Optional<AuthToken> findTopByUserIdAndTypeOrderByCreatedAtDesc(Long userId, TokenType type);

    // Marks every unused link of this kind as used, so only the newest link works
    @Modifying
    @Query("update AuthToken t set t.usedAt = :now "
            + "where t.userId = :userId and t.type = :type and t.usedAt is null")
    void invalidateUnused(@Param("userId") Long userId,
                          @Param("type") TokenType type,
                          @Param("now") LocalDateTime now);
}