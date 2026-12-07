
package com.fairticket;

import org.springframework.stereotype.Service;

@Service
public class RiskService {

    public static final double MEDIUM_THRESHOLD = 0.580;

    public static final double HIGH_THRESHOLD = 0.630;

    // 固定行為規則
    public boolean violatesRule(Behavior behavior) {

        return behavior.requestCount >= 10
                || (behavior.requestCount > 1
                && behavior.interval < 300);
    }

    // V3 混合風險偵測
    public String evaluate(
            Behavior behavior, double score) {

        // 固定規則優先判斷
        if (violatesRule(behavior)) {

            return "HIGH";
        }

        // AI 高風險
        if (score >= HIGH_THRESHOLD) {

            return "HIGH";
        }

        // AI 中風險
        if (score >= MEDIUM_THRESHOLD) {

            return "MEDIUM";
        }

        return "LOW";
    }

    // 保留舊版方法，避免V1測試程式失效
    public String evaluate(double score) {

        if (score >= 0.62) {
            return "HIGH";
        }

        if (score >= 0.57) {
            return "MEDIUM";
        }

        return "LOW";
    }
}
