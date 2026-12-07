# STAGEY V1.0-C FairTicket AI 整合紀錄

## 範圍與安全界線

本階段在 STAGEY 加入 FairTicket V3 風險檢查及 MEDIUM OTP 關卡，範圍限於一般購票與官方釋票購買。FairTicket 檢查不是付款、訂單或庫存服務：STAGEY 訂單、模擬付款及票券仍由原本的前端流程與瀏覽器 LocalStorage 管理。可繞過瀏覽器的正式售票系統必須在可信任的伺服器端執行同等檢查，本實作不宣稱能抵抗前端竄改，也不適合直接公開營運。

此處 DEMO-A／DEMO-B 與 FairTicket 測試帳號都是課堂示範身分，不是真實登入、實名認證或個人資料驗證；前端不要求身分證號碼或真實個資。沒有使用 Render 或其他公開服務作為 fallback。

## 原始 FairTicket 專案分析

檢視來源 sibling 專案 `../FairTicket-AI-main` 的 `README.md`、`API.md`、`pom.xml`、Controllers、Models、Services、AI 核心與靜態頁面。來源目錄可讀，但沒有 Git metadata；Java 原始檔沒有個人作者標頭，因此無法核實個人作者，沒有臆測作者姓名。來源未被修改；STAGEY 的相容模組保留來源程式及註記，詳見 `backend/fairticket-ai-integration/SOURCE-ATTRIBUTION.md`。

### 模型與原始風險處置

- 模型是來源中的 `AIDetectorV3`：5,000 筆固定種子產生的正常訓練樣本、200 棵 Isolation Trees、sample size 256、輸入特徵為最近 60 秒請求數、平均請求間隔（秒）與間隔變異數（秒平方）。未重新訓練、替換模型或改門檻。
- `RiskService` 先判固定規則：最近請求數達 10，或請求數大於 1 且最新間隔小於 300 ms，直接 HIGH；否則模型分數 `>= 0.630` 為 HIGH、`>= 0.580` 為 MEDIUM，其餘 LOW。
- 原購票 API 的 LOW 會呼叫 `IdentityService.reserveTickets`，增加該測試身分的累計購票數；原 OTP 成功也會完成購買並增加累計購買數。因此 `/api/purchase` 不是安全的付款前預檢 API，本整合不以它做 STAGEY 風險關卡。
- 原始測試身分為 `Test User/TEST001`、`Amy/TEST002`、`John/TEST003`、`Bot Test/BOT001`。來源 IdentityService 的限購是每身分四張，與 STAGEY 每活動跨場次合計兩張不同；STAGEY 不採用原後端限額作為訂單／庫存來源。

### 原始 API 契約

來源 README 的啟動範例使用 8081，API.md 的 Base URL 亦寫 8081；實際整合服務另使用 8082，避免與使用者原有 `localhost:8080` 後端衝突。原始 Controller 將正常業務結果以 JSON 回傳，通常是 HTTP 200；Spring 對無法解析的請求可能回傳 4xx。

| Method / path | Request | 實際效果與回應 |
|---|---|---|
| `POST /api/purchase` | `{name, identity, area, quantity}`；區域 A/B/C，數量 1–4 | 身分驗證後記錄行為並評分。LOW 會檢查並保留原後端四張限額、回傳模擬購票成功；MEDIUM 建立 OTP challenge，尚未購買；HIGH 攔截。資料錯誤、身分錯誤、限購失敗亦以 JSON 表示。 |
| `POST /api/verify` | `{name, identity, area, quantity, code}` | 驗證 OTP；成功後會呼叫原 `reserveTickets` 完成模擬購買，不適合作為 STAGEY 無副作用的 OTP 驗證。 |
| `POST /api/simulate` | 無 request body | 產生 20 筆人工異常行為樣本，只更新 Simulator 統計，不建立購買。回傳 `{total, allowed, verification, blocked}`。 |
| `GET /api/stats` | 無 | 回傳原購票、OTP、Simulator 統計和最近最多 100 筆 logs。 |

來源 OTP 綁定 identity、area、quantity，60 秒到期、最多三次嘗試、成功後一次性失效；來源 OTP 成功是「購票」而非單純核驗。來源沒有 STAGEY 活動、場次、票區 ID 或 request ID。

## 整合架構與 API

STAGEY repository 內新增獨立 Spring Boot 相容模組 `backend/fairticket-ai-integration`。它重用來源 Isolation Forest、風險規則、實名測試身分及 OTP 核心，在同一個 Spring application context 中保留原 API、Dashboard 和 Simulator，另外提供不執行原購買／限額預留的付款前風險檢查。服務只綁 `127.0.0.1:8082`；Vite 開發代理將同源 `/api` 轉送至該服務。原始 `8080` 不需修改或停止。

`POST /api/integration/preflight` request：

```json
{
  "name": "Amy",
  "identity": "TEST002",
  "area": "A",
  "quantity": 1,
  "concertId": "STG003",
  "sessionId": "SES003",
  "zoneId": "SES003-A",
  "ticketType": "standard",
  "requestId": "STAGEY-VERIFY-unique-id",
  "purchaseType": "GENERAL"
}
```

`purchaseType` 為 `GENERAL` 或 `OFFICIAL_RELEASE`；釋票需帶 `releaseId`。實際前端從目前選票產生 request。`area` 由 STAGEY zone ID 的尾碼 A/B/C 對應，不改 STAGEY 價格或票區資料。

| 回應 | HTTP / JSON 行為 | STAGEY 行為 |
|---|---|---|
| LOW | 200，`success:true, decision:"LOW", requireVerification:false` | 可繼續原本本機訂單／模擬付款步驟。 |
| MEDIUM | 200，`success:true, decision:"MEDIUM", requireVerification:true, challengeId` | 顯示 OTP 欄位；沒有 challenge 或格式不符不放行。 |
| HIGH | 200，`success:true, decision:"HIGH", requireVerification:false` | 阻擋，不建立訂單／票券。`success` 僅表示檢查請求有效，不表示交易獲准。 |
| 身分拒絕 | 200，`success:false, decision:"IDENTITY_REJECTED"` | 阻擋。 |
| 無效 request | 400，`decision:"INVALID"` | 阻擋。 |

`POST /api/integration/verify` request 為 `{booking: <同一份 preflight 欄位>, challengeId, code}`。成功回 200 `success:true, decision:"VERIFIED"`；錯碼、過期、重放或 challenge 不匹配回 200 `success:false, decision:"OTP_REJECTED"`；身分錯誤回 `IDENTITY_REJECTED`；格式錯誤回 HTTP 400。OTP 由後端 Terminal 顯示，不回傳給瀏覽器。

除來源 OTP 規則外，整合 challenge 另外綁定 challenge ID 與完整 STAGEY request fingerprint：request ID、活動、場次、zone、票種、購買類別、release ID、區域、數量及會員測試 identity。任一選票內容或會員改變，都不能沿用舊 challenge。Challenge 有效 60 秒、最多三次、一次性使用。

## 會員、限購與交易相容性

- `DEMO-A → Amy / TEST002`、`DEMO-B → John / TEST003`。來源的行為紀錄、challenge 與測試購買帳本以 identity 分開，因此兩個示範會員不共用風險行為或原後端限額 key。
- STAGEY 原 LocalStorage key、舊資料格式與共用 DEMO-A/B 選會員機制不變；未清除任何使用者 LocalStorage。STAGEY 的每活動跨場次兩張規則仍由原本 `validateSelection`／訂單流程負責，涵蓋有效持有或保留的票券；退票後釋出的容量依原資料計算。
- 一般購票及官方釋票購買都先執行相同風險 gate。OTP 成功前不建立釋票訂單、不消耗 release；LOW／OTP 成功後才進原本購票流程。退票、釋票狀態、庫存與訂單結構未因風險 API 改變。
- 後端風險檢查的通過不寫入原 `purchaseSuccess`、不預留原後端票額，也不代表 STAGEY 模擬付款完成。使用者仍需明確按原本操作建立訂單及模擬付款。

## Dashboard、Simulator 與統計

原 `/api/stats` 欄位及來源購票／OTP／Simulator 統計保留；Dashboard 增加獨立的 `riskChecks`、`riskAllowed`、`riskVerification`、`riskBlocked`、`riskIdentityRejected`、`riskInvalidRequests`、`riskOtpAttempts`、`riskOtpSuccess` 與 `source:"RISK_CHECK"` logs。新風險核驗不計入原購票成功或 Simulator 數字。原 Simulator 頁及 20 筆測試邏輯保留，不向外部售票網站發請求。

## 啟動方式與測試網址

需求：Java 21、Maven、Node/npm。以下 CMD 指令使用本工作區路徑。請在兩個 CMD 視窗分別執行；若使用者原有 5173 服務仍在執行，勿再啟動另一個程序佔用 5173，可改用下面的 5174 命令。

**CMD 視窗 1 — 整合後端（8082）：**

```cmd
cd /d "C:\Users\ruiyu\OneDrive\文件\GitHub\STAGEY\backend\fairticket-ai-integration"
mvn spring-boot:run
```

**CMD 視窗 2 — Vite 前端（預設開發代理指向 8082）：**

```cmd
cd /d "C:\Users\ruiyu\OneDrive\文件\GitHub\STAGEY"
set FAIRTICKET_API_TARGET=http://127.0.0.1:8082
npm.cmd run dev -- --host 127.0.0.1 --port 5174 --strictPort
```

如果 5173 空閒，可把最後一行的 port 改成 5173。後端可用 `http://127.0.0.1:8082/dashboard.html` 查看監控，`http://127.0.0.1:8082/simulator.html` 開啟本機模擬器，`http://127.0.0.1:8082/api/stats` 檢查 JSON 統計。

前端驗收網址（依實際 Vite port 將 5174 替換為 5173）：

- 首頁：`http://127.0.0.1:5174/`
- 一般購票：`http://127.0.0.1:5174/#/concerts/STG003/booking?session=SES003`
- 原始獨立泳池頁：`http://127.0.0.1:5174/pool.html`

**Production build／preview：** Vite proxy 只存在於 development server，靜態 preview 或部署不會自動代理 API。於 build 時設定完整可連線的 API base URL；部署環境應使用 HTTPS、可由瀏覽器連線的 API URL，並設定精確 CORS，或在實際 web server／edge 設定同源反向代理。不可將 `127.0.0.1` 當成遠端使用者的後端位址。

```cmd
cd /d "C:\Users\ruiyu\OneDrive\文件\GitHub\STAGEY"
set VITE_FAIRTICKET_API_BASE_URL=http://127.0.0.1:8082
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

本機 preview 的 CORS allow-list 預設含 localhost/127.0.0.1 的 4173；未列出的其他 production origin 需明確設定 `fairticket.cors.allowed-origins`，不要使用萬用來源。服務及行為紀錄存在記憶體，重啟後清空；不應直接暴露於公網。

## 變更檔案

- 前端：`src/stagey/antiScalping/antiScalpingService.ts`、`src/stagey/pages/BookingPage.tsx`、`src/stagey/pages/TicketExchangePage.tsx`、`src/vite-env.d.ts`、`vite.config.ts`。
- 後端：`backend/fairticket-ai-integration/pom.xml`、`SOURCE-ATTRIBUTION.md`、`src/main/resources/application.properties`；來源核心 `AIDetectorV3.java`、`Behavior.java`、`BehaviorDataGenerator.java`、`BehaviorService.java`、`IdentityService.java`、`IsolationForest.java`、`RiskService.java`、`VerificationService.java`、`MonitoringService.java`、`TicketController.java`、`SimulationController.java`、`Main.java`；新增 `AntiScalpingIntegrationController.java`、`FairTicketCorsConfig.java`；靜態頁 `index.html`、`simulator.html`、`dashboard.html`（Dashboard 額外顯示獨立風險統計）。
- 文件：`.gitignore`、`docs/anti-scalping-integration-v1.0-c.md`。

來源 `index.html` 與 `simulator.html` 複製內容已與 sibling 版本比對；來源專案及 `pool.html` 未修改。

## 驗證紀錄與尚未驗證項目

| 項目 | 結果 |
|---|---|
| TypeScript 與 Vite production build | 通過：`npm.cmd run build`。保留既有 Three.js 500 KB chunk warning，未調高門檻。 |
| Maven | `mvn spring-boot:run` 在 Java 21 啟動成功；`mvn -f backend\fairticket-ai-integration\pom.xml clean package` BUILD SUCCESS。模組未附 Java tests（No tests to run）。 |
| `git diff --check` | 通過。 |
| LOW 一般購票／模擬付款／電子票券 | 已於隔離的 5174 origin 驗證原流程可完成；risk preflight 不等同付款成功。 |
| LOW 官方釋票 | 已驗證 DEMO-A 退票後由 DEMO-B 經風險關卡取得釋票；原訂單與票券流程保持工作。 |
| MEDIUM 與 OTP | 實際 V3 preflight 產生 MEDIUM；瀏覽器顯示 OTP；錯誤碼被拒，後端 Terminal 的正確碼成功。成功後頁面明確顯示尚未建立訂單／付款，Stats 為 `riskVerification=1`、`riskOtpAttempts=2`、`riskOtpSuccess=1`、`purchaseSuccess=0`。 |
| HIGH | 已由來源固定規則／V3 API 測試確認攔截；一般購票 UI 曾顯示「交易已暫停」。 |
| 身分拒絕、OTP 綁定／重放 | API 測試確認無效身分拒絕；challenge 對改動 request binding 及成功後重放拒絕。 |
| 重複點擊、會員／選票變更中的 stale 結果 | 在真實 API 前增加短暫測試延遲後同時點兩次，實際只送出 1 次 preflight；分別在請求等待時切換 DEMO-A→DEMO-B、A 區→B 區，舊請求被取消、沒有將結果套用到新身分／選票，也沒有建立訂單。 |
| DEMO-A/B、跨場次兩張、一般購票／退票／釋票 | 已以瀏覽器隔離測試流程確認會員訂單列表分開、課堂模擬跨場次限購 2 張及原交易流程可用。 |
| 首頁／pool 頁 | 已檢查首頁六個入口、日夜模式及回首頁後 Canvas identity；`pool.html` 可獨立載入、Settings 可展開。 |
| Dashboard／Simulator | 後端統計 API 確認風險計數與原購票／Simulator 欄位分開；相容頁 HTTP 回應正常，原 index/simulator 靜態內容比對一致。 |
| 後端離線 | 已在隔離 browser origin 停止整合後端後送出購票驗證；Vite proxy 回 HTTP 500，頁面顯示 API 回應錯誤，沒有建立訂單，確認 fail-closed。 |
| 實際逾時的瀏覽器錯誤 UI、production preview／部署 | adapter 有 10 秒 timeout／取消處理；本次沒有完成超時等待的完整瀏覽器驗收，也未完成 production preview 或部署環境驗收。 |
| LocalStorage 舊版資料 | 未清除、未改 key，既有資料格式仍由原程式讀取；本階段未對每種歷史 payload 執行完整 fixture 矩陣。 |

瀏覽器驗收使用獨立 `127.0.0.1:5174`，不清除或寫入原有 `localhost:5173` 的 LocalStorage。為產生真實模型決策，MEDIUM 測試向本機 integration API 送入了少量隔離 preflight 行為紀錄；這不是 Simulator 樣本，也不建立 STAGEY 訂單。

## 人工驗收建議

1. 依上方 CMD 指令啟動後端與 Vite，開啟一般購票測試網址並選會員、場次、票區與數量。
2. 確認 LOW 可前往原本建立模擬訂單／付款；不要把風險檢查結果視為付款或真實票券。
3. 要驗證 MEDIUM，對同一示範會員依不同 request ID 多次送出正常 preflight，使 V3 的真實行為分數進入 MEDIUM；查看後端 CMD 輸出的 OTP，測試錯誤碼及正確碼。不得手動偽造風險分數。
4. 以高頻請求或 Simulator 驗證 HIGH 與原 Dashboard 計數；Simulator 結果應留在 simulator 欄位。
5. 確認服務離線或拒絕時頁面不建立訂單；於官方釋票頁確認未驗證前不消耗 release。

## 已知限制與 V1.0-D 建議

- 目前只適合本機課堂展示：測試身份可由前端觀察、OTP 印在 Terminal、後端狀態與統計存在記憶體；不能視為真實實名認證、身份安全、抗重放的正式服務或伺服器端交易授權。
- STAGEY 前端目前仍保有 LocalStorage 模擬訂單與付款。正式售票需後端權威訂單、庫存、付款與限購交易，並由伺服器端在同一交易流程執行風險檢查，重新設計身份認證、OTP 傳遞、節流／重放防護、稽核與部署監控。
- V1.0-D 可另行規劃正式服務端交易邊界、可驗證身份 provider、OTP delivery、持久化／資料保留策略及 production 部署和端到端測試；本次未開始該階段。
