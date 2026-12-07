package com.fairticket;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import javax.servlet.FilterChain;
import javax.servlet.ServletException;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.web.filter.OncePerRequestFilter;

public class RenderDemoAccessFilter extends OncePerRequestFilter {

    private static final long RATE_WINDOW_NANOS = 60_000_000_000L;
    private static final int MAX_API_REQUESTS_PER_WINDOW = 120;
    private static final String HEALTH_PATH = "/health";

    private final byte[] expectedCredentials;
    private long rateWindowStartedAt = System.nanoTime();
    private int apiRequestsInWindow;

    public RenderDemoAccessFilter(String username, String password) {
        if (username == null || username.trim().isEmpty()
                || username.contains(":")
                || password == null || password.length() < 16) {
            throw new IllegalStateException(
                    "render-demo requires STAGEY_DEMO_AUTH_USERNAME "
                            + "and a STAGEY_DEMO_AUTH_PASSWORD of at least 16 characters.");
        }
        expectedCredentials = (username + ":" + password)
                .getBytes(StandardCharsets.UTF_8);
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {
        String path = request.getRequestURI().substring(
                request.getContextPath().length());
        if ("GET".equals(request.getMethod()) && HEALTH_PATH.equals(path)) {
            filterChain.doFilter(request, response);
            return;
        }

        if (!hasValidCredentials(request)) {
            response.setHeader("WWW-Authenticate", "Basic realm=\"STAGEY demo\"");
            response.setHeader("Cache-Control", "no-store");
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED);
            return;
        }

        if (path.startsWith("/api/") && !allowApiRequest()) {
            response.setHeader("Retry-After", "60");
            response.setHeader("Cache-Control", "no-store");
            response.sendError(HttpStatus.TOO_MANY_REQUESTS.value());
            return;
        }

        filterChain.doFilter(request, response);
    }

    private boolean hasValidCredentials(HttpServletRequest request) {
        String authorization = request.getHeader("Authorization");
        if (authorization == null
                || authorization.length() <= 6
                || !authorization.regionMatches(true, 0, "Basic ", 0, 6)) {
            return false;
        }
        try {
            byte[] suppliedCredentials = Base64.getDecoder()
                    .decode(authorization.substring(6).trim());
            return MessageDigest.isEqual(expectedCredentials, suppliedCredentials);
        } catch (IllegalArgumentException invalidBase64) {
            return false;
        }
    }

    private synchronized boolean allowApiRequest() {
        long now = System.nanoTime();
        if (now - rateWindowStartedAt >= RATE_WINDOW_NANOS) {
            rateWindowStartedAt = now;
            apiRequestsInWindow = 0;
        }
        if (apiRequestsInWindow >= MAX_API_REQUESTS_PER_WINDOW) {
            return false;
        }
        apiRequestsInWindow++;
        return true;
    }
}
