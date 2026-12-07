package com.fairticket;

import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/integration")
public class AntiScalpingIntegrationController {

    private final BehaviorService behaviorService;
    private final AIDetectorV3 aiDetector;
    private final RiskService riskService;
    private final IdentityService identityService;
    private final VerificationService verificationService;
    private final MonitoringService monitoringService;

    public AntiScalpingIntegrationController(
            BehaviorService behaviorService,
            AIDetectorV3 aiDetector,
            RiskService riskService,
            IdentityService identityService,
            VerificationService verificationService,
            MonitoringService monitoringService) {
        this.behaviorService = behaviorService;
        this.aiDetector = aiDetector;
        this.riskService = riskService;
        this.identityService = identityService;
        this.verificationService = verificationService;
        this.monitoringService = monitoringService;
    }

    @PostMapping("/preflight")
    public synchronized ResponseEntity<Map<String, Object>> preflight(
            @RequestBody BookingRequest request) {
        if (!validRequest(request)) {
            monitoringService.recordRiskAssessment(
                    null, 0, "N/A", "RISK_INVALID");
            return ResponseEntity.badRequest().body(response(
                    false, "INVALID", "購票資料錯誤", false, null));
        }

        String name = request.name.trim();
        String identity = request.identity.trim();
        if (!identityService.verify(name, identity)) {
            monitoringService.recordRiskAssessment(
                    null, 0, "N/A", "RISK_IDENTITY_REJECTED");
            return ResponseEntity.ok(response(
                    false, "IDENTITY_REJECTED", "身分認證失敗",
                    false, null));
        }

        String area = request.area.trim();
        String binding = binding(request);
        verificationService.cancel(identity);

        Behavior behavior = behaviorService.record(identity, request.quantity);
        double score = aiDetector.detect(behavior);
        String risk = riskService.evaluate(behavior, score);

        System.out.printf(
                "STAGEY preflight | identity=%s | AI Score: %.4f | Risk Level: %s%n",
                identity, score, risk);

        if ("HIGH".equals(risk)) {
            monitoringService.recordRiskAssessment(
                    behavior, score, risk, "RISK_BLOCKED");
            return ResponseEntity.ok(response(
                    true, risk, "偵測到異常購票行為，交易已暫停",
                    false, null));
        }

        if ("MEDIUM".equals(risk)) {
            String challengeId = verificationService.generateChallenge(
                    identity, area, request.quantity, binding);
            monitoringService.recordRiskAssessment(
                    behavior, score, risk, "RISK_VERIFICATION");
            return ResponseEntity.ok(response(
                    true, risk, "請完成額外身分驗證",
                    true, challengeId));
        }

        monitoringService.recordRiskAssessment(
                behavior, score, risk, "RISK_ALLOWED");
        return ResponseEntity.ok(response(
                true, risk, "後端風險檢查通過。",
                false, null));
    }

    @PostMapping("/verify")
    public synchronized ResponseEntity<Map<String, Object>> verify(
            @RequestBody VerificationRequest request) {
        if (request == null || !validRequest(request.booking)
                || !isSixDigitCode(request.code)
                || request.challengeId == null
                || request.challengeId.trim().isEmpty()) {
            monitoringService.recordRiskOtp(false);
            return ResponseEntity.badRequest().body(response(
                    false, "INVALID", "驗證資料錯誤", false, null));
        }

        BookingRequest booking = request.booking;
        String identity = booking.identity.trim();
        if (!identityService.verify(booking.name.trim(), identity)) {
            monitoringService.recordRiskOtp(false);
            return ResponseEntity.ok(response(
                    false, "IDENTITY_REJECTED", "身分認證失敗",
                    false, null));
        }

        boolean verified = verificationService.verifyChallenge(
                identity,
                request.challengeId.trim(),
                request.code.trim(),
                booking.area.trim(),
                booking.quantity,
                binding(booking));
        monitoringService.recordRiskOtp(verified);

        return ResponseEntity.ok(response(
                verified,
                verified ? "VERIFIED" : "OTP_REJECTED",
                verified ? "OTP 驗證成功，可繼續 STAGEY 模擬購票。"
                        : "驗證失敗或驗證碼已失效",
                false, null));
    }

    private boolean validRequest(BookingRequest request) {
        if (request == null
                || blank(request.name)
                || blank(request.identity)
                || blank(request.area)
                || blank(request.concertId)
                || blank(request.sessionId)
                || blank(request.zoneId)
                || blank(request.ticketType)
                || blank(request.requestId)
                || blank(request.purchaseType)
                || request.quantity < 1
                || request.quantity > 4
                || !("A".equals(request.area.trim())
                        || "B".equals(request.area.trim())
                        || "C".equals(request.area.trim()))
                || !"standard".equals(request.ticketType.trim())) {
            return false;
        }
        if ("OFFICIAL_RELEASE".equals(request.purchaseType.trim())) {
            if (blank(request.releaseId) || request.releaseId.trim().length() > 200) {
                return false;
            }
        } else if (!"GENERAL".equals(request.purchaseType.trim())
                || !blank(request.releaseId)) {
            return false;
        }
        return request.name.trim().length() <= 100
                && request.identity.trim().length() <= 100
                && request.concertId.trim().length() <= 100
                && request.sessionId.trim().length() <= 100
                && request.zoneId.trim().length() <= 100
                && request.requestId.trim().length() <= 100;
    }

    private boolean blank(String value) {
        return value == null || value.trim().isEmpty();
    }

    private boolean isSixDigitCode(String code) {
        return code != null && code.trim().matches("\\d{6}");
    }

    private String binding(BookingRequest request) {
        return String.join("\u001f",
                request.requestId.trim(),
                request.concertId.trim(),
                request.sessionId.trim(),
                request.zoneId.trim(),
                request.ticketType.trim(),
                request.purchaseType.trim(),
                request.releaseId == null ? "" : request.releaseId.trim(),
                request.area.trim(),
                Integer.toString(request.quantity));
    }

    private Map<String, Object> response(
            boolean success,
            String decision,
            String message,
            boolean requireVerification,
            String challengeId) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("success", success);
        result.put("decision", decision);
        result.put("message", message);
        result.put("requireVerification", requireVerification);
        if (challengeId != null) {
            result.put("challengeId", challengeId);
        }
        return result;
    }

    public static class BookingRequest {
        public String name;
        public String identity;
        public String area;
        public int quantity;
        public String concertId;
        public String sessionId;
        public String zoneId;
        public String ticketType;
        public String requestId;
        public String purchaseType;
        public String releaseId;
    }

    public static class VerificationRequest {
        public BookingRequest booking;
        public String challengeId;
        public String code;
    }
}
