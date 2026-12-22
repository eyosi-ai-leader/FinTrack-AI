
package com.eyos.fintrack.service;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private static final Logger log =
            LoggerFactory.getLogger(EmailService.class);

    private final String mailUrl;
    private final String secret;
    private final HttpClient httpClient;

    public EmailService(
            @Value("${OTP_MAIL_URL:}") String mailUrl,
            @Value("${OTP_MAIL_SECRET:}") String secret) {

        this.mailUrl = mailUrl;
        this.secret = secret;

        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(20))
                .followRedirects(HttpClient.Redirect.NORMAL)
                .build();
    }

    public void send(String to, String subject, String html) {

        if (mailUrl.isBlank() || secret.isBlank()) {
            throw new IllegalStateException(
                    "Email service configuration is missing");
        }

        try {
            String payload = """
                    {
                      "secret": "%s",
                      "to": "%s",
                      "subject": "%s",
                      "html": "%s"
                    }
                    """.formatted(
                    jsonEscape(secret),
                    jsonEscape(to),
                    jsonEscape(subject),
                    jsonEscape(html)
            );

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(mailUrl))
                    .timeout(Duration.ofSeconds(60))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(
                            payload, StandardCharsets.UTF_8))
                    .build();

            HttpResponse<String> response = httpClient.send(
                    request,
                    HttpResponse.BodyHandlers.ofString(
                            StandardCharsets.UTF_8)
            );

            if (response.statusCode() < 200
                    || response.statusCode() >= 300
                    || !response.body().contains("\"success\":true")) {

                log.error("Email relay returned status {}",
                        response.statusCode());

                throw new IllegalStateException(
                        "Email relay rejected the request");
            }

            log.info("Email successfully sent to {}", to);

        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(
                    "Email request was interrupted", e);

        } catch (IOException | IllegalArgumentException e) {
            log.error("Email delivery failed for {}", to, e);
            throw new IllegalStateException(
                    "Could not send email", e);
        }
    }

    private String jsonEscape(String value) {
        StringBuilder result = new StringBuilder();

        for (char c : value.toCharArray()) {
            switch (c) {
                case '"' -> result.append("\\\"");
                case '\\' -> result.append("\\\\");
                case '\b' -> result.append("\\b");
                case '\f' -> result.append("\\f");
                case '\n' -> result.append("\\n");
                case '\r' -> result.append("\\r");
                case '\t' -> result.append("\\t");
                default -> {
                    if (c < 0x20) {
                        result.append(String.format("\\u%04x", (int) c));
                    } else {
                        result.append(c);
                    }
                }
            }
        }

        return result.toString();
    }

    public String layout(
            String heading,
            String message,
            String buttonText,
            String buttonUrl) {

        String button = (buttonText == null) ? "" : """
                <p style="margin:28px 0 0;">
                  <a href="%s" style="background:#3DDC97;color:#06210F;text-decoration:none;font-weight:600;padding:12px 24px;border-radius:8px;display:inline-block;">%s</a>
                </p>
                """.formatted(buttonUrl, buttonText);

        return """
                <div style="background:#F1F5F9;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;">
                  <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:16px;padding:32px;color:#0B0F14;">
                    <p style="margin:0 0 24px;font-size:20px;font-weight:700;">◆ FinTrack</p>
                    <h1 style="margin:0 0 12px;font-size:22px;">%s</h1>
                    <p style="margin:0;font-size:15px;line-height:1.6;color:#5B6B7E;">%s</p>
                    %s
                    <p style="margin:32px 0 0;font-size:12px;color:#9AA7B8;">If you did not expect this email, you can ignore it.</p>
                  </div>
                </div>
                """.formatted(heading, message, button);
    }
}
