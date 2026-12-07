
package com.fairticket;

import org.springframework.web.bind.annotation.*;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class SimulationController {

    private final AIDetectorV3 aiDetector;
    private final RiskService riskService;
    private final MonitoringService monitoringService;

    public SimulationController(
            AIDetectorV3 aiDetector,
            RiskService riskService,
            MonitoringService monitoringService) {

        this.aiDetector = aiDetector;
        this.riskService = riskService;
        this.monitoringService = monitoringService;
    }

    @PostMapping("/simulate")
    public Map<String, Object> simulate() {

        int total = 20;
        int allowed = 0;
        int verification = 0;
        int blocked = 0;

        BehaviorDataGenerator generator =
                new BehaviorDataGenerator(2033);

        System.out.println("======================");
        System.out.println("FairTicket AI V3 Simulation");
        System.out.println("======================");

        for (int i = 1; i <= total; i++) {

            Behavior behavior =
                    generator.generateAbnormal();

            double score =
                    aiDetector.detect(behavior);

            boolean ruleFlag =
                    riskService.violatesRule(behavior);

            String risk =
                    riskService.evaluate(behavior, score);

            monitoringService.record(
                    behavior, score, risk);

            if ("HIGH".equals(risk)) {

                blocked++;

            } else if ("MEDIUM".equals(risk)) {

                verification++;

            } else {

                allowed++;
            }

            System.out.printf(
                    "[SIMULATION %02d] "
                    + "Count: %d | "
                    + "Average: %.2f | "
                    + "Variance: %.2f | "
                    + "Score: %.4f | "
                    + "Rule: %b | "
                    + "Risk: %s%n",

                    i,
                    behavior.requestCount,
                    behavior.averageInterval,
                    behavior.intervalVariance,
                    score,
                    ruleFlag,
                    risk
            );
        }

        Map<String, Object> result = new HashMap<>();

        result.put("total", total);
        result.put("allowed", allowed);
        result.put("verification", verification);
        result.put("blocked", blocked);

        return result;
    }
}
