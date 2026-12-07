# FairTicket AI source attribution

This isolated integration module reuses the supplied `../FairTicket-AI-main`
project's Spring Boot application and FairTicket V3 core:

- `AIDetectorV3`, `IsolationForest`, `Behavior`, `BehaviorDataGenerator`,
  `BehaviorService`, and `RiskService`
- `IdentityService`, `VerificationService`, `MonitoringService`,
  `TicketController`, and `SimulationController`
- The supplied `index.html`, `dashboard.html`, and `simulator.html`

The original sibling project is not modified. The source files copied into this
module retain their original code comments. The supplied Java files contain no
individual author header, and the sibling directory has no Git metadata from
which to verify a person-level author attribution; no author name is inferred.

The following are additive STAGEY compatibility changes in this module:

- `AntiScalpingIntegrationController` provides payment-free preflight and
  request-bound OTP endpoints.
- `VerificationService` adds a challenge identifier and booking fingerprint
  while retaining the original OTP generation, expiry, attempt, and one-use
  behavior.
- `MonitoringService` adds separate risk-check counters; existing purchase and
  simulator counters remain unchanged.
- `dashboard.html` adds visibility for those separate counters.
