package com.fairticket;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.context.annotation.Profile;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Profile("local-repro-demo & !render-demo")
public class LocalReproDemoController {

    private static final String OTP_IDENTITY = "D1-LOCAL-REPRO";
    private static final String OTP_AREA = "A";
    private static final int OTP_QUANTITY = 1;
    private static final String OTP_BINDING =
            "V1.0-D1|MEDIUM|seed-20|A|1";

    private final AIDetectorV3 aiDetector;
    private final RiskService riskService;
    private final VerificationService verificationService =
            new VerificationService();

    public LocalReproDemoController(
            AIDetectorV3 aiDetector,
            RiskService riskService) {
        this.aiDetector = aiDetector;
        this.riskService = riskService;
    }

    @GetMapping(
            value = "/local-repro-demo",
            produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<Resource> page() {
        return ResponseEntity.ok()
                .contentType(MediaType.TEXT_HTML)
                .body(new ClassPathResource("local-repro-demo.html"));
    }

    @GetMapping("/local-repro-demo/api/samples")
    public Map<String, Object> samples() {
        List<Map<String, Object>> results = new ArrayList<>();
        results.add(evaluate("LOW", 0, false));
        results.add(evaluate("MEDIUM", 20, true));
        results.add(evaluate("HIGH", 0, true));

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("fixture", "LOCAL_ONLY");
        response.put("samples", results);
        return response;
    }

    @PostMapping("/local-repro-demo/api/otp/start")
    public synchronized ResponseEntity<Map<String, Object>> startOtp() {
        Map<String, Object> sample = evaluate("MEDIUM", 20, true);
        if (!"MEDIUM".equals(sample.get("decision"))) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(error(
                            "固定樣本目前未由模型判為 MEDIUM，未建立 OTP。"));
        }

        String challengeId = verificationService.generateChallenge(
                OTP_IDENTITY, OTP_AREA, OTP_QUANTITY, OTP_BINDING);
        String testCode =
                verificationService.localFixtureCode(OTP_IDENTITY);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("fixture", "LOCAL_ONLY");
        response.put("sample", sample);
        response.put("challengeId", challengeId);
        response.put("testCode", testCode);
        response.put("expiresInSeconds", 60);
        response.put("message", "已使用原 OTP service 建立本機測試 challenge。");
        return ResponseEntity.ok(response);
    }

    @PostMapping("/local-repro-demo/api/otp/verify")
    public synchronized ResponseEntity<Map<String, Object>> verifyOtp(
            @RequestBody(required = false) OtpRequest request) {
        if (request == null
                || request.challengeId == null
                || request.challengeId.trim().isEmpty()
                || request.code == null
                || !request.code.trim().matches("\\d{6}")) {
            return ResponseEntity.badRequest()
                    .body(error("請提供 challenge ID 與六位數 OTP。"));
        }

        boolean verified = verificationService.verifyChallenge(
                OTP_IDENTITY,
                request.challengeId.trim(),
                request.code.trim(),
                OTP_AREA,
                OTP_QUANTITY,
                OTP_BINDING);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("fixture", "LOCAL_ONLY");
        response.put("success", verified);
        response.put("decision", verified ? "VERIFIED" : "OTP_REJECTED");
        response.put("message", verified
                ? "原 OTP service 驗證成功；未建立購票或更新統計。"
                : "OTP 錯誤、已過期或已使用，未放行。");
        return ResponseEntity.ok(response);
    }

    private Map<String, Object> evaluate(
            String label, long seed, boolean abnormal) {
        BehaviorDataGenerator generator =
                new BehaviorDataGenerator(seed);
        Behavior behavior = abnormal
                ? generator.generateAbnormal()
                : generator.generateNormal();
        double score = aiDetector.detect(behavior);
        String decision = riskService.evaluate(behavior, score);

        Map<String, Object> features = new LinkedHashMap<>();
        features.put("requestCount", behavior.requestCount);
        features.put("lastIntervalMs", behavior.interval);
        features.put("quantity", behavior.quantity);
        features.put("averageIntervalMs", behavior.averageInterval);
        features.put("intervalVarianceMs2", behavior.intervalVariance);
        features.put("sessionDurationMs", behavior.sessionDuration);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("scenario", label);
        result.put("generator", abnormal ? "generateAbnormal" : "generateNormal");
        result.put("seed", seed);
        result.put("features", features);
        result.put("score", score);
        result.put("ruleTriggered", riskService.violatesRule(behavior));
        result.put("decision", decision);
        return result;
    }

    private Map<String, Object> error(String message) {
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("fixture", "LOCAL_ONLY");
        response.put("success", false);
        response.put("message", message);
        return response;
    }

    public static class OtpRequest {
        public String challengeId;
        public String code;
    }
}
