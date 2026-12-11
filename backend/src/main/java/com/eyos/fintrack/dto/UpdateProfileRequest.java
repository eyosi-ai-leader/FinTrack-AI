package com.eyos.fintrack.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// Used by PUT /api/auth/me. The email cannot be changed here.
public record UpdateProfileRequest(

        @NotBlank(message = "Full name is required")
        @Size(min = 2, max = 100, message = "Full name must be 2 to 100 characters")
        String fullName,

        // Optional. Accepts 0911223344, 911223344, 251911223344 or +251911223344
        @Pattern(regexp = "^$|^(\\+251|251|0)?[79]\\d{8}$",
                 message = "Enter a valid Ethiopian phone number, e.g. 0911223344")
        String phone,

        @NotBlank(message = "Currency is required")
        @Pattern(regexp = "^(ETB|USD|EUR|GBP)$", message = "Unsupported currency")
        String currency
) {}