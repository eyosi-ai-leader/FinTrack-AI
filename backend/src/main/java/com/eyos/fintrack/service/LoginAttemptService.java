package com.eyos.fintrack.service;

import com.eyos.fintrack.exception.TooManyRequestsException;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Service;

// Stops password guessing: 5 wrong passwords for the same email locks that email for 15 minutes.
// It lives in memory, so it resets when the backend restarts. That is fine for one server.
@Service
public class LoginAttemptService {

    private static final int MAX_FAILURES = 5;
    private static final Duration LOCK_TIME = Duration.ofMinutes(15);
    private static final int MAX_TRACKED = 10_000;

    private static class Attempt {
        int failures;
        Instant lockedUntil;
    }

    private final Map<String, Attempt> attempts = new ConcurrentHashMap<>();

    // Call before checking the password. Throws if this email is locked.
    public void checkAllowed(String key) {
        Attempt attempt = attempts.get(key);
        if (attempt == null || attempt.lockedUntil == null) {
            return;
        }
        if (Instant.now().isBefore(attempt.lockedUntil)) {
            throw new TooManyRequestsException();
        }
        attempts.remove(key); // the lock has expired
    }

    public void recordFailure(String key) {
        if (attempts.size() > MAX_TRACKED) {
            attempts.clear(); // safety net so the map can never grow forever
        }
        attempts.compute(key, (k, attempt) -> {
            Attempt a = attempt == null ? new Attempt() : attempt;
            a.failures++;
            if (a.failures >= MAX_FAILURES) {
                a.lockedUntil = Instant.now().plus(LOCK_TIME);
            }
            return a;
        });
    }

    public void recordSuccess(String key) {
        attempts.remove(key);
    }
}