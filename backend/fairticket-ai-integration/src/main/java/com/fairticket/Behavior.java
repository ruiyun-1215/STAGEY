
package com.fairticket;

public class Behavior {

    // V1 原有特徵
    public int requestCount;
    public long interval;
    public int quantity;
    public long timestamp;

    // V2 新增特徵
    public double averageInterval;
    public double intervalVariance;
    public long sessionDuration;

    // 保留 V1 Constructor
    public Behavior(int requestCount, long interval,
                    int quantity, long timestamp) {

        this(requestCount, interval, quantity,
                timestamp, 0, 0, 0);
    }

    // V2 Constructor
    public Behavior(int requestCount, long interval,
                    int quantity, long timestamp,
                    double averageInterval,
                    double intervalVariance,
                    long sessionDuration) {

        this.requestCount = requestCount;
        this.interval = interval;
        this.quantity = quantity;
        this.timestamp = timestamp;

        this.averageInterval = averageInterval;
        this.intervalVariance = intervalVariance;
        this.sessionDuration = sessionDuration;
    }

    // V1 AI 模型使用
    public double[] toArray() {

        return new double[] {
            requestCount,
            interval / 1000.0,
            quantity
        };
    }

    // V2 AI 模型使用
    public double[] toArrayV2() {

        return new double[] {
            requestCount,
            interval / 1000.0,
            quantity,
            averageInterval / 1000.0,
            intervalVariance / 1000000.0,
            sessionDuration / 1000.0
        };
    }
}
