package com.eyos.fintrack.exception;

public class EmailAlreadyExistsException extends RuntimeException {
    public EmailAlreadyExistsException() {
        super("This email is already registered");
    }
}