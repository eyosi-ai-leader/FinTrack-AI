package com.eyos.fintrack.controller;

import com.eyos.fintrack.service.EmailService;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

// TEMPORARY: delete this file after the test
@RestController
@RequestMapping("/api/auth")
public class DevMailTestController {

    private final EmailService emailService;

    public DevMailTestController(EmailService emailService) {
        this.emailService = emailService;
    }

    @GetMapping("/dev-test-email")
    public Map<String, String> test(@RequestParam String to) {
        String html = emailService.layout(
                "Email is working",
                "If you can read this, FinTrack can send emails.",
                "Open FinTrack",
                "http://localhost:3000");
        emailService.send(to, "FinTrack test email", html);
        return Map.of("message", "Sent to " + to);
    }
}