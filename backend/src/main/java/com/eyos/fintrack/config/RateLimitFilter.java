package com.eyos.fintrack.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

// Allows at most 20 POST requests per minute from one IP address to /api/auth/*.
// It lives in memory, so it resets when the backend restarts. That is fine for one server.
@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private static final int MAX_REQUESTS = 20;
    private static final long WINDOW_MILLIS = 60_000;
    private static final int MAX_TRACKED = 10_000;

    private static class Window {
        long start;
        int count;

        Window(long start) {
            this.start = start;
            this.count = 1;
        }
    }

    private final Map<String, Window> windows = new ConcurrentHashMap<>();

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !"POST".equals(request.getMethod())
                || !request.getRequestURI().startsWith("/api/auth/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        if (windows.size() > MAX_TRACKED) {
            windows.clear(); // safety net so the map can never grow forever
        }

        long now = System.currentTimeMillis();
        Window window = windows.compute(request.getRemoteAddr(), (ip, old) -> {
            if (old == null || now - old.start >= WINDOW_MILLIS) {
                return new Window(now);
            }
            old.count++;
            return old;
        });

        if (window.count > MAX_REQUESTS) {
            response.setStatus(429);
            response.setContentType("application/json");
            response.getWriter().write(
                    "{\"message\":\"Too many requests. Please wait a minute and try again.\"}");
            return;
        }
        chain.doFilter(request, response);
    }
}