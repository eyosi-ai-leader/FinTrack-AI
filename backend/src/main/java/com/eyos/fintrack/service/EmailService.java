package com.eyos.fintrack.service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import java.io.UnsupportedEncodingException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final JavaMailSender mailSender;
    private final String from;
    private final String fromName;

    public EmailService(JavaMailSender mailSender,
                        @Value("${app.mail.from}") String from,
                        @Value("${app.mail.from-name}") String fromName) {
        this.mailSender = mailSender;
        this.from = from;
        this.fromName = fromName;
    }

    // Sends one HTML email
    public void send(String to, String subject, String html) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, "UTF-8");
            helper.setFrom(from, fromName);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(html, true);
            mailSender.send(message);
            log.info("Email sent to {}", to);
        } catch (MessagingException | UnsupportedEncodingException | MailException e) {
            log.error("Could not send email to {}", to, e);
            throw new IllegalStateException("Could not send email", e);
        }
    }

    // Builds the shared email design. Pass null for buttonText to leave the button out.
    // Note: when we add user-typed text (like a name), we must escape it first.
    public String layout(String heading, String message, String buttonText, String buttonUrl) {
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