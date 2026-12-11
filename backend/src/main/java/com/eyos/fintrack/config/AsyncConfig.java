package com.eyos.fintrack.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;

// Lets methods marked @Async run in the background (emails are sent this way,
// so a slow mail server never makes register or forgot-password wait)
@Configuration
@EnableAsync
public class AsyncConfig {
}