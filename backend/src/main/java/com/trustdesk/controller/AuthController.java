package com.trustdesk.controller;

import com.trustdesk.dto.LoginRequest;
import com.trustdesk.dto.LoginResponse;
import com.trustdesk.security.DemoTokenService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.security.MessageDigest;
import java.time.Instant;
import java.util.Map;

import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final DemoTokenService tokenService;

    @Value("${trustdesk.demo.email}")
    private String configuredEmail;

    @Value("${trustdesk.demo.password}")
    private String configuredPassword;

    public AuthController(
            DemoTokenService tokenService
    ) {
        this.tokenService = tokenService;
    }

    @PostMapping("/login")
    public LoginResponse login(
            @Valid @RequestBody LoginRequest request
    ) {

        boolean emailMatches =
                constantTimeEquals(
                        request.email(),
                        configuredEmail
                );

        boolean passwordMatches =
                constantTimeEquals(
                        request.password(),
                        configuredPassword
                );

        if (!emailMatches || !passwordMatches) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid email or password"
            );
        }

        String token =
                tokenService.createToken(configuredEmail);

        Instant expiresAt =
                tokenService.validateToken(token).expiresAt();

        return new LoginResponse(
                token,
                "Bearer",
                expiresAt,
                configuredEmail,
                "ADMIN"
        );
    }

    @GetMapping("/me")
    public Map<String, String> currentUser(
            Authentication authentication
    ) {

        return Map.of(
                "email", authentication.getName(),
                "role", "ADMIN"
        );
    }

    @PostMapping("/logout")
    public Map<String, String> logout(
            HttpServletRequest request
    ) {

        String authorization =
                request.getHeader("Authorization");

        if (authorization != null &&
                authorization.startsWith("Bearer ")) {

            tokenService.revokeToken(
                    authorization.substring(7).trim()
            );
        }

        return Map.of(
                "message",
                "Logged out successfully"
        );
    }

    private boolean constantTimeEquals(
            String provided,
            String expected
    ) {

        if (provided == null || expected == null) {
            return false;
        }

        return MessageDigest.isEqual(
                provided.getBytes(java.nio.charset.StandardCharsets.UTF_8),
                expected.getBytes(java.nio.charset.StandardCharsets.UTF_8)
        );
    }
}