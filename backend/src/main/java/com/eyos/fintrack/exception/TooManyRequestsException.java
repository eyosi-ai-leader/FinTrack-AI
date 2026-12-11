package com.eyos.fintrack.exception;

public class TooManyRequestsException extends RuntimeException {
    public TooManyRequestsException() {
        super("Too many failed login attempts. Please try again in 15 minutes.");
    }
}