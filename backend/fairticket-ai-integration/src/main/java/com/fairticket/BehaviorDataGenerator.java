
package com.fairticket;

import java.util.Random;

public class BehaviorDataGenerator {

    private final Random random;

    public BehaviorDataGenerator(long seed) {

        random = new Random(seed);
    }

    // 產生正常購票者的行為資料
    public Behavior generateNormal() {

        int count = 1 + random.nextInt(5);
        int quantity = 1 + random.nextInt(4);

        double[] intervals = new double[count - 1];

        for (int i = 0; i < intervals.length; i++) {

            // 涵蓋一般操作與較快速的人工操作
            if (random.nextDouble() < 0.2) {

                intervals[i] =
                        300 + random.nextInt(2500);

            } else {

                intervals[i] =
                        1000 + random.nextInt(13000);
            }
        }

        return createBehavior(quantity, intervals);
    }

    // 產生模擬異常行為特徵
    public Behavior generateAbnormal() {

        int count = 2 + random.nextInt(25);
        int quantity = 1 + random.nextInt(4);

        double[] intervals = new double[count - 1];

        for (int i = 0; i < intervals.length; i++) {

            intervals[i] =
                    50 + random.nextInt(2500);
        }

        return createBehavior(quantity, intervals);
    }

    // 根據操作間隔計算六項行為特徵
    private Behavior createBehavior(
            int quantity, double[] intervals) {

        double sum = 0;

        for (double gap : intervals) {
            sum += gap;
        }

        // 將資料限制在60秒觀察期間
        if (sum >= 60000) {

            double scale = 59000.0 / sum;

            for (int i = 0; i < intervals.length; i++) {
                intervals[i] *= scale;
            }
        }

        sum = 0;

        for (double gap : intervals) {
            sum += gap;
        }

        double average = intervals.length == 0
                ? 0 : sum / intervals.length;

        double variance = 0;

        for (double gap : intervals) {

            double difference = gap - average;

            variance += difference * difference;
        }

        if (intervals.length > 0) {

            variance /= intervals.length;
        }

        long lastInterval = intervals.length == 0
                ? 0
                : Math.round(
                    intervals[intervals.length - 1]
                );

        return new Behavior(
                intervals.length + 1,
                lastInterval,
                quantity,
                System.currentTimeMillis(),
                average,
                variance,
                Math.round(sum)
        );
    }
}
