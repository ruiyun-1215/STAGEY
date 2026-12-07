
package com.fairticket;

import java.util.*;

public class IsolationForest {

    private final List<Node> trees = new ArrayList<>();
    private final Random random = new Random(42);

    private final int numberOfTrees;
    private final int sampleSize;

    public IsolationForest(int numberOfTrees,
                           int sampleSize) {

        this.numberOfTrees = numberOfTrees;
        this.sampleSize = sampleSize;
    }

    // Isolation Tree 的節點
    private static class Node {

        int feature;
        double split;
        int size;

        Node left;
        Node right;

        boolean leaf;
    }

    // 訓練模型
    public void fit(double[][] data) {

        trees.clear();

        for (int i = 0; i < numberOfTrees; i++) {

            List<double[]> sample =
                    new ArrayList<>(Arrays.asList(data));

            Collections.shuffle(sample, random);

            int size = Math.min(
                    sampleSize, sample.size()
            );

            sample = new ArrayList<>(
                    sample.subList(0, size)
            );

            int maxDepth = (int) Math.ceil(
                    Math.log(size) / Math.log(2)
            );

            trees.add(buildTree(sample, 0, maxDepth));
        }
    }

    // 遞迴建立 Isolation Tree
    private Node buildTree(
            List<double[]> data,
            int depth,
            int maxDepth) {

        Node node = new Node();

        node.size = data.size();

        if (depth >= maxDepth || data.size() <= 1) {

            node.leaf = true;
            return node;
        }

        int featureCount = data.get(0).length;

        List<Integer> features = new ArrayList<>();

        for (int f = 0; f < featureCount; f++) {

            double min = Double.POSITIVE_INFINITY;
            double max = Double.NEGATIVE_INFINITY;

            for (double[] row : data) {
                min = Math.min(min, row[f]);
                max = Math.max(max, row[f]);
            }

            if (min < max) {
                features.add(f);
            }
        }

        if (features.isEmpty()) {
            node.leaf = true;
            return node;
        }

        int feature = features.get(
                random.nextInt(features.size())
        );

        double min = Double.POSITIVE_INFINITY;
        double max = Double.NEGATIVE_INFINITY;

        for (double[] row : data) {

            min = Math.min(min, row[feature]);
            max = Math.max(max, row[feature]);
        }

        double split = min +
                random.nextDouble() * (max - min);

        List<double[]> left = new ArrayList<>();
        List<double[]> right = new ArrayList<>();

        for (double[] row : data) {

            if (row[feature] <= split) {
                left.add(row);
            } else {
                right.add(row);
            }
        }

        if (left.isEmpty() || right.isEmpty()) {
            node.leaf = true;
            return node;
        }

        node.feature = feature;
        node.split = split;

        node.left = buildTree(
                left, depth + 1, maxDepth
        );

        node.right = buildTree(
                right, depth + 1, maxDepth
        );

        return node;
    }

    // 計算平均路徑長度的校正值
    private double c(int n) {

        if (n <= 1) {
            return 0;
        }

        if (n == 2) {
            return 1;
        }

        return 2 * (Math.log(n - 1) + 0.5772156649)
                - 2.0 * (n - 1) / n;
    }

    // 計算資料在樹中的路徑長度
    private double pathLength(
            double[] data,
            Node node,
            int depth) {

        if (node.leaf) {
            return depth + c(node.size);
        }

        if (data[node.feature] <= node.split) {

            return pathLength(
                    data, node.left, depth + 1
            );

        } else {

            return pathLength(
                    data, node.right, depth + 1
            );
        }
    }

    // 計算異常分數
    public double anomalyScore(double[] data) {

        if (trees.isEmpty()) {
            throw new IllegalStateException(
                    "Model is not trained"
            );
        }

        double total = 0;
        double normalizer = 0;

        for (Node tree : trees) {

            total += pathLength(data, tree, 0);
            normalizer += c(tree.size);
        }

        if (normalizer == 0) {
            return 0.5;
        }

        return Math.pow(2, -total / normalizer);
    }
}
