
package com.fairticket;

import org.springframework.stereotype.Service;
import java.util.*;

@Service
public class BehaviorService {

    private final Map<String, List<Long>> requestHistory =
            new HashMap<>();

    private final Map<String, Long> lastRequest =
            new HashMap<>();

    public synchronized Behavior record(
            String identity, int quantity) {

        long now = System.currentTimeMillis();

        List<Long> history =
                requestHistory.computeIfAbsent(
                    identity,
                    key -> new ArrayList<>()
                );

        // 只保留最近60秒的紀錄
        history.removeIf(
                time -> now - time >= 60000
        );

        history.add(now);

        int requestCount = history.size();

        // 計算最近兩次請求的間隔
        long interval = 0;

        if (lastRequest.containsKey(identity)
                && requestCount > 1) {

            interval = now - lastRequest.get(identity);
        }

        lastRequest.put(identity, now);

        // 儲存每次操作的時間間隔
        List<Long> intervals = new ArrayList<>();

        for (int i = 1; i < history.size(); i++) {

            long gap =
                    history.get(i) - history.get(i - 1);

            intervals.add(gap);
        }

        // 計算平均操作間隔
        double averageInterval = 0;

        if (!intervals.isEmpty()) {

            double sum = 0;

            for (long gap : intervals) {
                sum += gap;
            }

            averageInterval =
                    sum / intervals.size();
        }

        // 計算操作間隔變異數
        double intervalVariance = 0;

        if (!intervals.isEmpty()) {

            double sumSquared = 0;

            for (long gap : intervals) {

                double difference =
                        gap - averageInterval;

                sumSquared +=
                        difference * difference;
            }

            intervalVariance =
                    sumSquared / intervals.size();
        }

        // 計算觀察期間的操作持續時間
        long sessionDuration = 0;

        if (history.size() > 1) {

            sessionDuration =
                    now - history.get(0);
        }

        // 顯示V2行為特徵
        System.out.println("======================");
        System.out.println("V2 Behavior Features");

        System.out.println(
                "Request Count: " + requestCount);

        System.out.println(
                "Last Interval(ms): " + interval);

        System.out.println(
                "Quantity: " + quantity);

        System.out.printf(
                "Average Interval(ms): %.2f%n",
                averageInterval);

        System.out.printf(
                "Interval Variance(ms^2): %.2f%n",
                intervalVariance);

        System.out.println(
                "Session Duration(ms): "
                        + sessionDuration);

        System.out.println("======================");

        return new Behavior(
                requestCount,
                interval,
                quantity,
                now,
                averageInterval,
                intervalVariance,
                sessionDuration
        );
    }
}
