# STAGEY — API Contract v0.1
2026-12-03 · 草案，尚無實際API或資料庫
React前端透過服務層向後端提出請求；Supabase及後端部署暫定。下列路徑為擬議契約，不是已存在服務。
- GET /api/concerts, /api/concerts/:id, /api/venues/:id/seat-view：場次與場館、舞台配置、區域座標、照片。
- POST /api/booking/verify、/api/orders、/api/orders/:id/payment：驗證、庫存鎖定、模擬付款及票券；伺服器從登入身分取得使用者，不信任客戶端價格、持票數或所有權。
- POST /api/seat-photos：上傳及審核；限制類型大小、移除不必要定位與敏感資訊。
- GET/POST /api/exchange/posts；POST /api/exchange/posts/:id/requests；POST /api/exchange/transactions/:id/confirm 或 /payment：驗證活動許可、時間、持票、限額、原價，原子交易及失敗回復；避免重複票券、競態、重複付款。
- GET/POST /api/lost-found；POST /api/lost-found/:id/claims：公告與認領；非公開證明僅授權人員可見。
- /api/account、/api/messages、/api/notifications、/api/admin：登入身分與角色限制。
## 防黃牛介面
後端內部模組接收購票請求及必要伺服器端驗證資料，具體欄位待設計。初期Mock；後期替換實作而非改前端。回傳示例：{"requestId":"demo-001","decision":"allow","messageCode":"VERIFICATION_PASSED"}。
decision: allow / challenge / deny / error。服務異常不得默默跳過驗證；提供清楚重試與人工處理方向。判斷細節留後端，避免公開敏感資訊。模擬結果不得宣稱正式防護。
## 共通
JSON、穩定ID、ISO日期、TWD整數金額；統一錯誤碼及HTTP狀態，交易使用冪等與資料庫鎖/約束。認證、授權、RLS、稽核、最少資料；秘密只在伺服器，.env.example僅占位。實際schema、API版本、驗證規格及錯誤格式於實作前確認。

## V0.3-A mock read model
Client-only fixtures and synchronous service; no actual HTTP API. Concert, Venue and EventSession use stable IDs; ISO calendar date and integer TWD minimum price. Listing returns one row per session with joined concert/venue. Region western/asian; status on/soon/sold/ended are explicit fictional fixture values, not live availability. Query filters region, keyword, venue ID, month, status, sort. Detail uses concert ID and optional session ID. Future server adapter and timestamps/availability validation pending.

## V0.3-B mock detail extension
TicketZone has stable session-scoped id, label, integer TWD price, available count; generated fixtures only, zero available outside on status. Max 2 per concert across sessions is a proposed demo rule, not enforced until transaction implementation. Seat-view links carry concert, session and venue IDs; destination implementation pending. Server must validate IDs and inventory independently.

## V0.3-C mock booking
BookingSelection: concertId/sessionId/zoneId/ticketType (standard)/quantity. BookingQuote adds unitPrice/total/currency TWD/venueId, derived from fixtures. validateSelection checks association, status, quantity, inventory and combined limit using explicitly simulated existingCount. mockVerify supports allow/challenge/deny/error only as selectable classroom scenarios; challenge completion is illustrative. No server enforcement, holds, persistent counts or orders yet. Real service must independently validate all fields and implement atomic reservation and identity.

## V0.3-D browser-local order model
DemoOrder extends BookingQuote with id, status pending/paid/cancelled/expired, createdAt/expiresAt epoch milliseconds, paymentAttempts and lastPayment. Holds last five minutes. Pending and paid consume fixture stock and demo user limit. Failure retains hold; cancel/expiry releases; paid is terminal. Single-tab localStorage mock only, not a multi-user atomic inventory or trustworthy authorization system. Simulated existing count is an additional test input, not an identity. No real payment or personal data. Server transaction, idempotency and authentication still required.

## V0.3-E demo tickets
DemoTicket has id, orderId, concertId, sessionId, venueId, zoneId, ticketType, unitPrice, ordinal, status issued. Derived from paid DemoOrder only; deterministic id orderId + -T01 etc. No independent storage or issuance side effects; removing demo order removes tickets. This is not a signed ticket or admission credential. Text identifier only; real QR encoding, scan verification, ownership, transfer and server persistence deferred.

## V0.4-A seat-view read model
Client-only schematic venue layout keyed by existing venue ID; A/B/C codes map to session-scoped TicketZone IDs. Query concert/session/venue must agree; zone optional. Prices and availability derived from existing fixtures and local active orders, no independent inventory. No real seat geometry or official view claims. Future floor/seat, camera and photo metadata pending.

## V0.4-B schematic 3D
Taipei Arena only, procedural illustrative geometry, zone and lateral sample position mapped to synthetic camera coordinates. No real Seat ID, measured dimensions, exact sightline, asset or photo claim. Other venues retain 2D. No new API or inventory mutation.

## V0.4-C local photo prototype
Local key stagey-seat-photos-v1; photo ID, venue/session/zone, raster JPEG data, note, pending/approved/rejected. Ended session only; 5 MB input, JPEG re-encode at max 1200px, five records maximum. No backend upload, official photo claims, actual authentication, or cross-user moderation; future API must enforce ownership, access and privacy checks.

## V1.1 實際整合狀態（以程式碼為準）

本文件前段的 Supabase、訂單及座位照片端點多為未實作草案；不可視為現有 API。活動／場館／票務 fixtures、會員切換、訂單、模擬付款、票券、退票、釋票及失物認領主要由瀏覽器端服務與既有 LocalStorage 管理，並非後端資料庫或伺服器權威交易。

已存在的 FairTicket 整合端點（Spring Boot 預設 `127.0.0.1:8082`）：

| Method / path | 用途 | 注意事項 |
|---|---|---|
| `POST /api/integration/preflight` | STAGEY 一般購票及官方釋票付款前風險檢查 | `purchaseType` 為 `GENERAL` 或 `OFFICIAL_RELEASE`；不建立 STAGEY 訂單或付款。 |
| `POST /api/integration/verify` | 綁定 challenge、身分示範值及選票 fingerprint 的 OTP 驗證 | 成功只表示可繼續 STAGEY 模擬流程，不代表交易成功。 |
| `GET /api/stats` | FairTicket Dashboard 統計 | 包含付款前風險、舊購票、OTP 及 Simulator 分類統計。 |
| `POST /api/simulate` | 原 FairTicket Simulator 合成測試 | 非實際購票交易；公開環境須限制存取。 |
| `POST /api/purchase`、`POST /api/verify` | 保留的原 FairTicket 範例流程 | 與 STAGEY 的 `/api/integration/*` adapter 不同；公開環境不得未經授權直接暴露。 |

D1 `/local-repro-demo` 及其 `/local-repro-demo/api/*` 只在 Spring `local-repro-demo` profile 啟用，僅供本機合成樣本／OTP 重現，不屬一般或公開 API。

前端 `antiScalpingService` 使用建置時 `VITE_FAIRTICKET_API_BASE_URL`；空值代表同源 `/api`。Vite dev server 可用 `FAIRTICKET_API_TARGET` 代理 `/api`，Preview／靜態主機不會自動套用 dev proxy。後端 CORS 屬性為 `fairticket.cors.allowed-origins`，目前僅設定本機來源；CORS 不提供認證或授權。詳見 [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)。
