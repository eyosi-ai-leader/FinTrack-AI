package com.eyos.fintrack.service;

import com.eyos.fintrack.entity.AuthToken;
import com.eyos.fintrack.entity.TokenType;
import com.eyos.fintrack.exception.BadRequestException;
import com.eyos.fintrack.repository.AuthTokenRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

// Creates and checks the one-time tokens inside the emailed links
@Service
public class EmailTokenService {

    private static final String INVALID_LINK = "This link is invalid or has expired";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final AuthTokenRepository tokenRepository;

    public EmailTokenService(AuthTokenRepository tokenRepository) {
        this.tokenRepository = tokenRepository;
    }

    // Creates a new token and returns the raw value to put in the email link.
    // Older unused links of the same kind stop working.
    @Transactional
    public String issue(Long userId, TokenType type) {
        LocalDateTime now = LocalDateTime.now();
        tokenRepository.invalidateUnused(userId, type, now);

        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String raw = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        AuthToken token = new AuthToken();
        token.setUserId(userId);
        token.setType(type);
        token.setTokenHash(hash(raw));
        token.setExpiresAt(now.plus(type.getLifetime()));
        tokenRepository.save(token);

        return raw;
    }

    // Checks the token, marks it as used and returns the user it belongs to.
    // Throws one generic error for wrong, used, expired or wrong-type tokens.
    @Transactional
    public Long consume(String raw, TokenType type) {
        AuthToken token = tokenRepository.findByTokenHash(hash(raw.trim()))
                .orElseThrow(() -> new BadRequestException(INVALID_LINK));

        LocalDateTime now = LocalDateTime.now();
        if (token.getType() != type || token.getUsedAt() != null || token.getExpiresAt().isBefore(now)) {
            throw new BadRequestException(INVALID_LINK);
        }

        token.setUsedAt(now);
        tokenRepository.save(token);
        return token.getUserId();
    }

    // True if a link of this kind was created in the last "within" time. Used to stop email spam.
    @Transactional(readOnly = true)
    public boolean issuedRecently(Long userId, TokenType type, Duration within) {
        return tokenRepository.findTopByUserIdAndTypeOrderByCreatedAtDesc(userId, type)
                .map(t -> t.getCreatedAt().isAfter(LocalDateTime.now().minus(within)))
                .orElse(false);
    }

    private String hash(String raw) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(raw.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is not available", e);
        }
    }
}