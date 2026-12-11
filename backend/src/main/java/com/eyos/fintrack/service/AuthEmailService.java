package com.eyos.fintrack.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;

// All the account emails. Each one runs in the background and never throws:
// if the mail server is down, the user action still succeeds and we only write a log line.
@Service
public class AuthEmailService {

    private static final Logger log = LoggerFactory.getLogger(AuthEmailService.class);

    private final EmailService emailService;
    private final String frontendUrl;

    public AuthEmailService(EmailService emailService,
                            @Value("${app.frontend-url}") String frontendUrl) {
        this.emailService = emailService;
        this.frontendUrl = frontendUrl;
    }

    @Async
    public void sendVerification(String to, String fullName, String rawToken) {
        String html = emailService.layout(
                "Verify your email",
                "Hi " + firstName(fullName) + ", thanks for joining FinTrack. "
                        + "Confirm your email address to finish setting up your account. "
                        + "This link works for 24 hours.",
                "Verify my email",
                frontendUrl + "/verify-email?token=" + rawToken);
        safeSend(to, "Verify your FinTrack email", html);
    }

    @Async
    public void sendWelcome(String to, String fullName) {
        String html = emailService.layout(
                "Welcome to FinTrack, " + firstName(fullName),
                "Your email is verified and your account is ready. A good way to start: add your "
                        + "latest income and expenses, set a budget for your biggest category, "
                        + "and create a savings goal.",
                "Open FinTrack",
                frontendUrl + "/dashboard");
        safeSend(to, "Welcome to FinTrack", html);
    }

    @Async
    public void sendPasswordReset(String to, String fullName, String rawToken) {
        String html = emailService.layout(
                "Reset your password",
                "Hi " + firstName(fullName) + ", we received a request to reset your FinTrack "
                        + "password. This link works for 1 hour. If you did not ask for it, "
                        + "you can safely ignore this email.",
                "Choose a new password",
                frontendUrl + "/reset-password?token=" + rawToken);
        safeSend(to, "Reset your FinTrack password", html);
    }

    @Async
    public void sendPasswordChanged(String to, String fullName) {
        String html = emailService.layout(
                "Your password was changed",
                "Hi " + firstName(fullName) + ", the password of your FinTrack account was just "
                        + "changed. If this was you, there is nothing more to do. If it was not "
                        + "you, reset your password now.",
                "Reset my password",
                frontendUrl + "/forgot-password");
        safeSend(to, "Your FinTrack password was changed", html);
    }

    private void safeSend(String to, String subject, String html) {
        try {
            emailService.send(to, subject, html);
        } catch (Exception e) {
            log.warn("Could not send \"{}\" email to {}: {}", subject, to, e.getMessage());
        }
    }

    // First word of the name, escaped, because it is written into HTML
    private String firstName(String fullName) {
        String first = fullName == null ? "" : fullName.trim().split("\\s+")[0];
        return HtmlUtils.htmlEscape(first.isEmpty() ? "there" : first);
    }
}