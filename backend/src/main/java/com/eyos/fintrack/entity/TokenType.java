package com.eyos.fintrack.entity;

import java.time.Duration;

// The two kinds of emailed links, and how long each one stays valid
public enum TokenType {
    VERIFY_EMAIL(Duration.ofHours(24)),
    RESET_PASSWORD(Duration.ofHours(1));

    private final Duration lifetime;

    TokenType(Duration lifetime) {
        this.lifetime = lifetime;
    }

    public Duration getLifetime() {
        return lifetime;
    }
}