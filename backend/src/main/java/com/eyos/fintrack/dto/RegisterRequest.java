package com.eyos.fintrack.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(

        @NotBlank(message = "Full name is required")
        @Size(min = 2, max = 100, message = "Full name must be 2 to 100 characters")
        String fullName,

        @NotBlank(message = "Email is required")
        @Email(message = "Enter a valid email address")
        @Size(max = 255, message = "Email is too long")
        String email,

        // Optional. Accepts 0911223344, 911223344, 251911223344 or +251911223344
        @Pattern(regexp = "^$|^(\\+251|251|0)?[79]\\d{8}$",
                 message = "Enter a valid Ethiopian phone number, e.g. 0911223344")
        String phone,

        @NotBlank(message = "Password is required")
        @Size(min = 8, max = 72, message = "Password must be 8 to 72 characters")
        @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).+$",
                 message = "Password must contain a letter and a number")
        String password,

        @NotBlank(message = "Currency is required")
        @Pattern(regexp = "^(ETB|USD|EUR|GBP)$", message = "Unsupported currency")
        String currency,

        @AssertTrue(message = "You must accept the terms to continue")
        boolean termsAccepted
) {}