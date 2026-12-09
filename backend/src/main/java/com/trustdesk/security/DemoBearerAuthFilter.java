package com.trustdesk.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Component
public class DemoBearerAuthFilter extends OncePerRequestFilter {

    private final DemoTokenService tokenService;

    public DemoBearerAuthFilter(
            DemoTokenService tokenService
    ) {
        this.tokenService = tokenService;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {

        String authorization =
                request.getHeader("Authorization");

        if (authorization != null &&
                authorization.startsWith("Bearer ")) {

            String token =
                    authorization.substring(7).trim();

            DemoTokenService.Session session =
                    tokenService.validateToken(token);

            if (session != null) {

                var authentication =
                        UsernamePasswordAuthenticationToken.authenticated(
                                session.email(),
                                null,
                                List.of(
                                        new SimpleGrantedAuthority("ROLE_ADMIN")
                                )
                        );

                SecurityContextHolder.getContext()
                        .setAuthentication(authentication);
            }
        }

        filterChain.doFilter(request, response);
    }
}