package com.eyos.fintrack.dto;

public record UserResponse(
        Long id,
        String fullName,
        String email,
        String phone,
        String currency,
        boolean emailVerified
) {}