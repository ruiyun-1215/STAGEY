
package com.fairticket;

import org.springframework.web.bind.annotation.*;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class TicketController {

    private final BehaviorService behaviorService;
    private final AIDetectorV3 aiDetector;
    private final RiskService riskService;
    private final MonitoringService monitoringService;
    private final IdentityService identityService;
    private final VerificationService verificationService;

    public TicketController(
            BehaviorService behaviorService,
            AIDetectorV3 aiDetector,
            RiskService riskService,
            MonitoringService monitoringService,
            IdentityService identityService,
            VerificationService verificationService) {

        this.behaviorService = behaviorService;
        this.aiDetector = aiDetector;
        this.riskService = riskService;
        this.monitoringService = monitoringService;
        this.identityService = identityService;
        this.verificationService = verificationService;
    }

    private String readString(
            Map<String, Object> data, String key) {

        Object value = data.get(key);

        return value instanceof String
                ? ((String) value).trim() : "";
    }

    private int readQuantity(Map<String, Object> data) {

        Object value = data.get("quantity");

        if (!(value instanceof Number)) {
            return -1;
        }

        double quantity =
                ((Number) value).doubleValue();

        if (quantity < 1 || quantity > 4
                || quantity != Math.floor(quantity)) {

            return -1;
        }

        return (int) quantity;
    }

    private Map<String, Object> response(
            boolean success, String message) {

        Map<String, Object> result = new HashMap<>();

        result.put("success", success);
        result.put("message", message);

        return result;
    }

    private boolean validArea(String area) {

        return "A".equals(area)
                || "B".equals(area)
                || "C".equals(area);
    }

    private Map<String, Object> completePurchase(
            String identity, int quantity) {

        if (!identityService.reserveTickets(
                identity, quantity)) {

            return response(false,
                    "購票失敗：每人累計限購4張");
        }

        int remaining =
                4 - identityService.getPurchased(identity);

        return response(true,
                "購票成功（測試）！剩餘可購買 "
                        + remaining + " 張");
    }

    @PostMapping("/purchase")
    public synchronized Map<String, Object> purchase(
            @RequestBody Map<String, Object> data) {

        String name = readString(data, "name");
        String identity = readString(data, "identity");
        String area = readString(data, "area");

        int quantity = readQuantity(data);

        if (quantity == -1 || !validArea(area)) {

            monitoringService.recordPurchase(
                    null, 0, "N/A", "INVALID");

            return response(false, "購票資料錯誤");
        }

        // 模擬實名認證
        if (!identityService.verify(name, identity)) {

            monitoringService.recordPurchase(
                    null, 0, "N/A",
                    "IDENTITY_REJECTED");

            return response(false, "身分認證失敗");
        }

        // 蒐集使用者行為
        Behavior behavior =
                behaviorService.record(identity, quantity);

        // V3混合偵測
        double score = aiDetector.detect(behavior);

        String risk =
                riskService.evaluate(behavior, score);

        System.out.println("======================");
        System.out.println("FairTicket AI V3");

        System.out.printf(
                "AI Score: %.4f%n", score);

        System.out.println(
                "Rule Triggered: "
                + riskService.violatesRule(behavior));

        System.out.println(
                "Risk Level: " + risk);

        System.out.println("======================");

        // 高風險攔截
        if ("HIGH".equals(risk)) {

            verificationService.cancel(identity);

            monitoringService.recordPurchase(
                    behavior, score, risk, "BLOCKED");

            return response(false,
                    "偵測到異常購票行為，交易已暫停");
        }

        // 累計限購
        if (identityService.getPurchased(identity)
                + quantity > 4) {

            verificationService.cancel(identity);

            monitoringService.recordPurchase(
                    behavior, score, risk,
                    "LIMIT_REJECTED");

            return response(false,
                    "購票失敗：每人累計限購4張");
        }

        // 中風險額外驗證
        if ("MEDIUM".equals(risk)) {

            verificationService.generateCode(
                    identity, area, quantity);

            monitoringService.recordPurchase(
                    behavior, score, risk,
                    "VERIFICATION");

            Map<String, Object> result = response(
                    false, "請完成額外身分驗證");

            result.put("requireVerification", true);

            return result;
        }

        // 低風險正常購票
        verificationService.cancel(identity);

        Map<String, Object> result =
                completePurchase(identity, quantity);

        boolean success =
                Boolean.TRUE.equals(result.get("success"));

        monitoringService.recordPurchase(
                behavior, score, risk,
                success ? "ALLOWED" : "LIMIT_REJECTED");

        return result;
    }

    @PostMapping("/verify")
    public synchronized Map<String, Object> verify(
            @RequestBody Map<String, Object> data) {

        String name = readString(data, "name");
        String identity = readString(data, "identity");
        String area = readString(data, "area");
        String code = readString(data, "code");

        int quantity = readQuantity(data);

        if (quantity == -1 || !validArea(area)) {

            return response(false, "購票資料錯誤");
        }

        if (!identityService.verify(name, identity)) {

            return response(false, "身分認證失敗");
        }

        if (!verificationService.verifyCode(
                identity, code, area, quantity)) {

            monitoringService.recordVerification(
                    false, false);

            return response(false,
                    "驗證失敗或驗證碼已失效");
        }

        Map<String, Object> result =
                completePurchase(identity, quantity);

        boolean purchased =
                Boolean.TRUE.equals(result.get("success"));

        monitoringService.recordVerification(
                true, purchased);

        System.out.println("OTP Verification: SUCCESS");

        return result;
    }

    @GetMapping("/stats")
    public Map<String, Object> getStats() {

        return monitoringService.getStats();
    }
}
