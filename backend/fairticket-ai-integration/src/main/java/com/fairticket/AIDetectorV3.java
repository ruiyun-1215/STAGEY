
package com.fairticket;

import org.springframework.stereotype.Service;

@Service
public class AIDetectorV3 {

    private final IsolationForest model;

    public static final double THRESHOLD = 0.580;

    public AIDetectorV3() {

        model = new IsolationForest(200, 256);

        BehaviorDataGenerator generator =
                new BehaviorDataGenerator(42);

        double[][] trainingData =
                new double[5000][3];

        for (int i = 0; i < trainingData.length; i++) {

            trainingData[i] =
                    extractFeatures(
                        generator.generateNormal()
                    );
        }

        model.fit(trainingData);

        System.out.println("======================");
        System.out.println("Isolation Forest V3");
        System.out.println("AI Training Completed");
        System.out.println("Training Samples: 5000");
        System.out.println("Trees: 200");
        System.out.println("Features: 3");
        System.out.println("Threshold: " + THRESHOLD);
        System.out.println("======================");
    }

    private double[] extractFeatures(Behavior behavior) {

        return new double[] {

            behavior.requestCount,

            behavior.averageInterval / 1000.0,

            behavior.intervalVariance / 1000000.0
        };
    }

    public double detect(Behavior behavior) {

        return model.anomalyScore(
                extractFeatures(behavior)
        );
    }
}
