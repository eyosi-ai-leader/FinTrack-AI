package com.eyos.fintrack.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// Used by POST /api/auth/verify-email
public record TokenRequest(
        @NotBlank(message = "Token is required")
        @Size(max = 200, message = "Token is invalid")
        String token
) {}