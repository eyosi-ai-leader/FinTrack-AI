package com.eyos.fintrack.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// Used by POST /api/auth/reset-password
public record ResetPasswordRequest(

        @NotBlank(message = "Token is required")
        @Size(max = 200, message = "Token is invalid")
        String token,

        @NotBlank(message = "New password is required")
        @Size(min = 8, max = 72, message = "Password must be 8 to 72 characters")
        @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).+$",
                 message = "Password must contain a letter and a number")
        String newPassword
) {}