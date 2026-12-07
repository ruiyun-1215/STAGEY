
package com.fairticket;

import org.springframework.stereotype.Service;
import java.util.HashMap;
import java.util.Map;

@Service
public class IdentityService {

    private final Map<String, String> verifiedUsers =
            new HashMap<>();

    private final Map<String, Integer> purchaseHistory =
            new HashMap<>();

    public IdentityService() {

        // 預先建立虛構的實名認證帳號
        verifiedUsers.put("TEST001", "Test User");
        verifiedUsers.put("TEST002", "Amy");
        verifiedUsers.put("TEST003", "John");
        verifiedUsers.put("BOT001", "Bot Test");
    }

    // 確認姓名與認證代碼是否相符
    public boolean verify(String name, String identity) {

        return name.equals(verifiedUsers.get(identity));
    }

    // 查詢已購買的票券數量
    public synchronized int getPurchased(String identity) {

        return purchaseHistory.getOrDefault(identity, 0);
    }

    // 檢查限購數量並記錄購票
    public synchronized boolean reserveTickets(
            String identity, int quantity) {

        if (quantity < 1 || quantity > 4) {
            return false;
        }

        int purchased = getPurchased(identity);

        if (purchased + quantity > 4) {
            return false;
        }

        purchaseHistory.put(
                identity, purchased + quantity
        );

        return true;
    }
}
