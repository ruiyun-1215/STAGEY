
package com.fairticket;

import org.springframework.stereotype.Service;
import java.util.*;

@Service
public class MonitoringService {

    private final List<Map<String, Object>> logs =
            new ArrayList<>();

    private int total = 0;

    private int purchaseRequests = 0;
    private int purchaseSuccess = 0;
    private int purchaseBlocked = 0;
    private int purchaseVerification = 0;
    private int limitRejected = 0;
    private int identityRejected = 0;
    private int invalidRequests = 0;

    private int otpAttempts = 0;
    private int otpSuccess = 0;

    private int simulationTotal = 0;
    private int simulationAllowed = 0;
    private int simulationVerification = 0;
    private int simulationBlocked = 0;

    private int riskChecks = 0;
    private int riskAllowed = 0;
    private int riskVerification = 0;
    private int riskBlocked = 0;
    private int riskIdentityRejected = 0;
    private int riskInvalidRequests = 0;
    private int riskOtpAttempts = 0;
    private int riskOtpSuccess = 0;

    // 記錄實際購票請求
    public synchronized void recordPurchase(
            Behavior behavior, double score,
            String risk, String action) {

        purchaseRequests++;

        switch (action) {

            case "ALLOWED":
                purchaseSuccess++;
                break;

            case "BLOCKED":
                purchaseBlocked++;
                break;

            case "VERIFICATION":
                purchaseVerification++;
                break;

            case "LIMIT_REJECTED":
                limitRejected++;
                break;

            case "IDENTITY_REJECTED":
                identityRejected++;
                break;

            case "INVALID":
                invalidRequests++;
                break;
        }

        addLog(
                behavior, score, risk,
                action, "PURCHASE"
        );
    }

    // 記錄OTP驗證結果
    public synchronized void recordVerification(
            boolean verified, boolean purchased) {

        otpAttempts++;

        if (verified) {

            otpSuccess++;

            if (purchased) {
                purchaseSuccess++;
            } else {
                limitRejected++;
            }
        }

        String action;

        if (!verified) {

            action = "OTP_FAILED";

        } else if (purchased) {

            action = "OTP_PURCHASE_SUCCESS";

        } else {

            action = "OTP_LIMIT_REJECTED";
        }

        addLog(
                null, 0, "N/A",
                action, "OTP"
        );
    }

    // 記錄模擬測試
    public synchronized void record(
            Behavior behavior,
            double score, String risk) {

        simulationTotal++;

        String action;

        if ("HIGH".equals(risk)) {

            simulationBlocked++;
            action = "BLOCKED";

        } else if ("MEDIUM".equals(risk)) {

            simulationVerification++;
            action = "VERIFICATION";

        } else {

            simulationAllowed++;
            action = "ALLOWED";
        }

        addLog(
                behavior, score, risk,
                action, "SIMULATION"
        );
    }

    public synchronized void recordRiskAssessment(
            Behavior behavior, double score,
            String risk, String action) {
        switch (action) {
            case "RISK_ALLOWED":
                riskChecks++;
                riskAllowed++;
                break;
            case "RISK_VERIFICATION":
                riskChecks++;
                riskVerification++;
                break;
            case "RISK_BLOCKED":
                riskChecks++;
                riskBlocked++;
                break;
            case "RISK_IDENTITY_REJECTED":
                riskIdentityRejected++;
                break;
            case "RISK_INVALID":
                riskInvalidRequests++;
                break;
        }
        addLog(behavior, score, risk, action, "RISK_CHECK");
    }

    public synchronized void recordRiskOtp(boolean verified) {
        riskOtpAttempts++;
        if (verified) {
            riskOtpSuccess++;
        }
        addLog(null, 0, "N/A",
                verified ? "RISK_OTP_SUCCESS" : "RISK_OTP_FAILED",
                "RISK_CHECK");
    }

    // 建立統一格式的監控紀錄
    private void addLog(
            Behavior behavior, double score,
            String risk, String action,
            String source) {

        Map<String, Object> log =
                new LinkedHashMap<>();

        log.put("id", ++total);

        log.put("timestamp",
                System.currentTimeMillis());

        log.put("source", source);
        log.put("risk", risk);
        log.put("action", action);

        if (behavior != null) {

            log.put("requestCount",
                    behavior.requestCount);

            log.put("interval",
                    behavior.interval);

            log.put("quantity",
                    behavior.quantity);

            log.put("averageInterval",
                    behavior.averageInterval);

            log.put("intervalVariance",
                    behavior.intervalVariance);

            log.put("score", score);

        } else {

            log.put("score", null);
        }

        logs.add(0, log);

        if (logs.size() > 100) {

            logs.remove(logs.size() - 1);
        }
    }

    // 提供Dashboard統計資料
    public synchronized Map<String, Object> getStats() {

        Map<String, Object> stats =
                new LinkedHashMap<>();

        stats.put("model", "Isolation Forest V3");

        stats.put("total", total);

        stats.put("purchaseRequests", purchaseRequests);
        stats.put("purchaseSuccess", purchaseSuccess);
        stats.put("purchaseBlocked", purchaseBlocked);
        stats.put("purchaseVerification", purchaseVerification);
        stats.put("limitRejected", limitRejected);
        stats.put("identityRejected", identityRejected);
        stats.put("invalidRequests", invalidRequests);

        stats.put("otpAttempts", otpAttempts);
        stats.put("otpSuccess", otpSuccess);

        double otpSuccessRate = otpAttempts == 0
                ? 0
                : 100.0 * otpSuccess / otpAttempts;

        stats.put("otpSuccessRate", otpSuccessRate);

        stats.put("simulationTotal", simulationTotal);
        stats.put("simulationAllowed", simulationAllowed);
        stats.put("simulationVerification",
                simulationVerification);
        stats.put("simulationBlocked", simulationBlocked);

        stats.put("riskChecks", riskChecks);
        stats.put("riskAllowed", riskAllowed);
        stats.put("riskVerification", riskVerification);
        stats.put("riskBlocked", riskBlocked);
        stats.put("riskIdentityRejected", riskIdentityRejected);
        stats.put("riskInvalidRequests", riskInvalidRequests);
        stats.put("riskOtpAttempts", riskOtpAttempts);
        stats.put("riskOtpSuccess", riskOtpSuccess);

        stats.put("logs", new ArrayList<>(logs));

        return stats;
    }
}
