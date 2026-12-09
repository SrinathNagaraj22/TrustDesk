package com.trustdesk.security;

import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class DemoTokenService {

    private static final Duration TOKEN_LIFETIME =
            Duration.ofHours(8);

    private final Map<String, Session> sessions =
            new ConcurrentHashMap<>();

    private final SecureRandom secureRandom =
            new SecureRandom();

    public record Session(
            String email,
            Instant expiresAt
    ) {}

    public String createToken(String email) {

        byte[] bytes = new byte[48];
        secureRandom.nextBytes(bytes);

        String token = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(bytes);

        sessions.put(
                token,
                new Session(
                        email,
                        Instant.now().plus(TOKEN_LIFETIME)
                )
        );

        return token;
    }

    public Session validateToken(String token) {

        if (token == null || token.isBlank()) {
            return null;
        }

        Session session = sessions.get(token);

        if (session == null) {
            return null;
        }

        if (Instant.now().isAfter(session.expiresAt())) {
            sessions.remove(token);
            return null;
        }

        return session;
    }

    public void revokeToken(String token) {
        if (token != null) {
            sessions.remove(token);
        }
    }
}