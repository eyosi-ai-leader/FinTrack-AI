package com.eyos.fintrack.controller;

import com.eyos.fintrack.dto.ChangePasswordRequest;
import com.eyos.fintrack.dto.EmailRequest;
import com.eyos.fintrack.dto.LoginRequest;
import com.eyos.fintrack.dto.LoginResponse;
import com.eyos.fintrack.dto.RegisterRequest;
import com.eyos.fintrack.dto.ResetPasswordRequest;
import com.eyos.fintrack.dto.TokenRequest;
import com.eyos.fintrack.dto.UpdateProfileRequest;
import com.eyos.fintrack.dto.UserResponse;
import com.eyos.fintrack.service.AuthService;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<UserResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    // Needs a valid token. Returns the logged-in user.
    @GetMapping("/me")
    public UserResponse me(@AuthenticationPrincipal Jwt jwt) {
        return authService.getCurrentUser(userId(jwt));
    }

    // Edit name, phone and currency
    @PutMapping("/me")
    public UserResponse updateProfile(
            @AuthenticationPrincipal Jwt jwt, @Valid @RequestBody UpdateProfileRequest request) {
        return authService.updateProfile(userId(jwt), request);
    }

    @PutMapping("/password")
    public Map<String, String> changePassword(
            @AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ChangePasswordRequest request) {
        authService.changePassword(userId(jwt), request);
        return Map.of("message", "Password changed");
    }

    // ---- The endpoints below are public: the user is not logged in when they use them ----

    @PostMapping("/verify-email")
    public Map<String, String> verifyEmail(@Valid @RequestBody TokenRequest request) {
        authService.verifyEmail(request.token());
        return Map.of("message", "Email verified");
    }

    @PostMapping("/resend-verification")
    public Map<String, String> resendVerification(@Valid @RequestBody EmailRequest request) {
        authService.resendVerification(request.email());
        return Map.of("message", "If your account needs verification, we sent a new link.");
    }

    @PostMapping("/forgot-password")
    public Map<String, String> forgotPassword(@Valid @RequestBody EmailRequest request) {
        authService.forgotPassword(request.email());
        return Map.of("message", "If an account exists for that email, we sent a reset link.");
    }

    @PostMapping("/reset-password")
    public Map<String, String> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        authService.resetPassword(request);
        return Map.of("message", "Password updated");
    }

    private Long userId(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }
}