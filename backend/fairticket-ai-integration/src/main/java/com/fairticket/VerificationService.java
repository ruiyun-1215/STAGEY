
package com.fairticket;

import org.springframework.stereotype.Service;
import java.security.SecureRandom;
import java.util.HashMap;
import java.util.Map;

@Service
public class VerificationService {

    private final SecureRandom random =
            new SecureRandom();

    private final Map<String, Challenge> challenges =
            new HashMap<>();

    private static class Challenge {

        String code;
        String area;
        int quantity;
        String challengeId;
        String binding;
        long expiry;
        int attempts;

        Challenge(
                String code, String area, int quantity,
                String challengeId, String binding) {

            this.code = code;
            this.area = area;
            this.quantity = quantity;
            this.challengeId = challengeId;
            this.binding = binding;

            // 驗證碼60秒後失效
            this.expiry =
                    System.currentTimeMillis() + 60000;

            this.attempts = 0;
        }
    }

    // 產生一次性驗證碼
    public synchronized void generateCode(
            String identity, String area, int quantity) {

        Challenge existing = challenges.get(identity);

        if (existing != null &&
                System.currentTimeMillis() < existing.expiry) {
            return;
        }

        String code = String.valueOf(
                100000 + random.nextInt(900000)
        );

        challenges.put(
                identity,
                new Challenge(code, area, quantity, "", "")
        );

        // 僅供本機Demo使用
        System.out.println("======================");
        System.out.println("OTP Verification Code");
        System.out.println("Code: " + code);
        System.out.println("Expires in 60 seconds");
        System.out.println("======================");
    }

    // 檢查驗證碼
    public synchronized boolean verifyCode(
            String identity, String code,
            String area, int quantity) {

        Challenge challenge = challenges.get(identity);
        return verify(challenge, identity, code, area, quantity, null, null);
    }

    public synchronized String generateChallenge(
            String identity, String area, int quantity,
            String binding) {
        cancel(identity);

        byte[] token = new byte[16];
        random.nextBytes(token);
        StringBuilder challengeId = new StringBuilder();
        for (byte value : token) {
            challengeId.append(String.format("%02x", value));
        }

        String code = String.valueOf(
                100000 + random.nextInt(900000)
        );
        challenges.put(identity, new Challenge(
                code, area, quantity, challengeId.toString(), binding));

        System.out.println("======================");
        System.out.println("STAGEY OTP Verification Code");
        System.out.println("Code: " + code);
        System.out.println("Expires in 60 seconds");
        System.out.println("======================");
        return challengeId.toString();
    }

    synchronized String localFixtureCode(String identity) {
        Challenge challenge = challenges.get(identity);
        if (challenge == null
                || System.currentTimeMillis() >= challenge.expiry) {
            return null;
        }
        return challenge.code;
    }

    public synchronized boolean verifyChallenge(
            String identity, String challengeId, String code,
            String area, int quantity, String binding) {
        Challenge challenge = challenges.get(identity);
        return verify(
                challenge, identity, code, area, quantity,
                challengeId, binding);
    }

    private boolean verify(
            Challenge challenge, String identity, String code,
            String area, int quantity, String challengeId,
            String binding) {

        if (challenge == null) {
            return false;
        }

        if (System.currentTimeMillis() >= challenge.expiry) {

            challenges.remove(identity);
            return false;
        }

        if (challenge.attempts >= 3) {
            return false;
        }

        challenge.attempts++;

        if (!challenge.code.equals(code)
                || !challenge.area.equals(area)
                || challenge.quantity != quantity
                || (challengeId != null
                        && !challenge.challengeId.equals(challengeId))
                || (binding != null
                        && !challenge.binding.equals(binding))) {
            return false;
        }

        // 使用後立即刪除，避免重複使用
        challenges.remove(identity);

        return true;
    }

    public synchronized void cancel(String identity) {
        challenges.remove(identity);
    }
}
