package com.eyos.fintrack.service;

import com.eyos.fintrack.dto.ChangePasswordRequest;
import com.eyos.fintrack.dto.LoginRequest;
import com.eyos.fintrack.dto.LoginResponse;
import com.eyos.fintrack.dto.RegisterRequest;
import com.eyos.fintrack.dto.UpdateProfileRequest;
import com.eyos.fintrack.dto.UserResponse;
import com.eyos.fintrack.entity.User;
import com.eyos.fintrack.exception.BadRequestException;
import com.eyos.fintrack.exception.EmailAlreadyExistsException;
import com.eyos.fintrack.exception.EmailNotVerifiedException;
import com.eyos.fintrack.exception.InvalidCredentialsException;
import com.eyos.fintrack.repository.UserRepository;
import java.time.LocalDateTime;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final LoginAttemptService loginAttemptService;
    private final boolean requireVerifiedEmail;

    public AuthService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService,
                       LoginAttemptService loginAttemptService,
                       @Value("${app.auth.require-verified-email}") boolean requireVerifiedEmail) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.loginAttemptService = loginAttemptService;
        this.requireVerifiedEmail = requireVerifiedEmail;
    }

    @Transactional
    public UserResponse register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase();

        if (userRepository.existsByEmail(email)) {
            throw new EmailAlreadyExistsException();
        }

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPhone(normalizePhone(request.phone()));
        user.setCurrency(request.currency().toUpperCase());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setTermsAcceptedAt(LocalDateTime.now());

        User saved = userRepository.save(user);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase();

        // Locked after 5 wrong passwords (see LoginAttemptService)
        loginAttemptService.checkAllowed(email);

        User user = userRepository.findByEmail(email).orElse(null);
        if (user == null || !passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            loginAttemptService.recordFailure(email);
            throw new InvalidCredentialsException();
        }
        if (requireVerifiedEmail && !user.isEmailVerified()) {
            throw new EmailNotVerifiedException();
        }

        loginAttemptService.recordSuccess(email);
        return new LoginResponse(
                jwtService.generateToken(user),
                jwtService.getExpiresInSeconds(),
                toResponse(user));
    }

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(InvalidCredentialsException::new);
        return toResponse(user);
    }

    // Name, phone and currency. The email stays the same.
    @Transactional
    public UserResponse updateProfile(Long userId, UpdateProfileRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(InvalidCredentialsException::new);

        user.setFullName(request.fullName().trim());
        user.setPhone(normalizePhone(request.phone()));
        user.setCurrency(request.currency().toUpperCase());

        return toResponse(userRepository.save(user));
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(InvalidCredentialsException::new);

        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Your current password is incorrect");
        }
        if (passwordEncoder.matches(request.newPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Your new password must be different from the current one");
        }

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
    }

    private UserResponse toResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getCurrency(),
                user.isEmailVerified());
    }

    // 0911223344 / 911223344 / 251911223344 / +251911223344  ->  +251911223344
    private String normalizePhone(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String digits = raw.replaceAll("[^0-9]", "");
        if (digits.startsWith("251")) {
            digits = digits.substring(3);
        } else if (digits.startsWith("0")) {
            digits = digits.substring(1);
        }
        return "+251" + digits;
    }
}