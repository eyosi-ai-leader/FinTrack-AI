package com.eyos.fintrack.dto;

public record LoginResponse(String accessToken, long expiresInSeconds, UserResponse user) {}