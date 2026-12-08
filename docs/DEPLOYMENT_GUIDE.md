# STAGEY 本機展示與 V1.2 部署準備

此文件包含本機展示方式及 V1.2 單一服務部署設定。沒有已驗證的公開網址；未建立 Render 服務、未部署。

## A. 本機開發展示

需求：Node.js（符合 Vite 6 執行需求）、npm、Java 21、Maven。

終端機一：由專案根目錄啟動前端。期末展示使用 5174；`vite.config.ts` 的 `/api` dev proxy 預設轉送至 `http://127.0.0.1:8082`。

```cmd
cd /d "C:\Users\ruiyu\OneDrive\文件\GitHub\STAGEY"
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 5174 --strictPort
```

終端機二：啟動整合後端（預設只綁 loopback，不供外部網路存取）。

```cmd
cd /d "C:\Users\ruiyu\OneDrive\文件\GitHub\STAGEY\backend\fairticket-ai-integration"
mvn spring-boot:run
```

Vite proxy 目標可用 `FAIRTICKET_API_TARGET` 覆寫，例如 `http://127.0.0.1:8082`。不要為此停止任何既有服務。若 API 未啟動，FairTicket 風險檢查應明確錯誤而不是放行。

## B. Production Build／Preview

一般本機 build 輸出為 repository 根目錄 `dist/`，含 `index.html` 與原始獨立 `pool.html` 兩個入口，base 為 `./`。Docker build 使用 `render-demo` mode 改用 `/stagey/`，包含入口、動態載入 chunks 和 `public/` 靜態資源；HashRouter 路由留在 `#` 後，重新整理不需伺服器 SPA fallback。

Production/Preview 的 API URL 是**建置時**由 `VITE_FAIRTICKET_API_BASE_URL` 注入 `import.meta.env`。空值時前端以相對 URL `/api/...` 請求同源；Vite 的 `FAIRTICKET_API_TARGET` dev proxy 不會自動存在於 `vite preview` 或靜態主機。

本機獨立驗證一般 build／Preview（只適用本機，不可把 loopback URL 用於公開前端）：

```cmd
cd /d "C:\Users\ruiyu\OneDrive\文件\GitHub\STAGEY"
set VITE_FAIRTICKET_API_BASE_URL=
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

`VITE_FAIRTICKET_API_BASE_URL` 空值時，前端使用 `${apiBaseUrl}${path}`，即 `/api/integration/...`，沒有重複 `/api`。正式服務同源提供 API；不要在發布 bundle 設定 localhost URL。一般本機 Vite 的 dev proxy 仍只在開發伺服器生效。

## C. V1.2 單一服務部署

### 建議：單一 Spring Boot 服務，同源、以 `/stagey/` 掛載前端

目前 Spring Boot 已提供 API，並有 FairTicket 原始靜態頁。若以 Vite `dist` 的 `index.html` 直接覆蓋 `src/main/resources/static/index.html`，會覆蓋既有 FairTicket 首頁；不可照此操作。

Dockerfile 的前端 build stage 以 lockfile 執行 `npm ci`，再由 Maven build stage 將生成的 `dist/` 複製至 `static/stagey/` 後封裝 JAR；不將 build 輸出加入 Git。既有 FairTicket `static/index.html`、`dashboard.html`、`simulator.html` 不覆蓋。render-demo profile 的 `/` 導向 `/stagey/`，原獨立 pool build 可從 `/stagey/pool.html` 載入。

正式 build 的 `VITE_FAIRTICKET_API_BASE_URL` 留空，前端以 `/api/...` 同源呼叫；render-demo 設定 `0.0.0.0` 並使用 Render `PORT`。正式 profile 不啟用 CORS config；Render HTTPS 在服務前終止 TLS。全部路徑除無敏感資訊的 GET `/health` 外均由伺服器端 Basic Auth 保護。一般本機 `application.properties` 預設仍為 `127.0.0.1:8082`。

### 另一方案：前端靜態主機＋獨立後端服務

將 `dist/` 部署到靜態主機，建置時設 `VITE_FAIRTICKET_API_BASE_URL=https://<實際後端網域>`；後端設 `FAIRTICKET_CORS_ALLOWED_ORIGINS=https://<實際前端網域>`，並配置 HTTPS、對外 bind／port。`<...>` 是設定佔位符，非已存在網址。需維護兩個部署目標、兩組環境設定及 CORS；好處是前端與後端可獨立發布及擴縮，但要驗證跨 origin 及靜態主機同時提供 `index.html`、`pool.html`。

### 公開展示保護範圍

- **存取控制**：Docker 啟動 `render-demo` profile；伺服器端 Basic Auth 保護 `/stagey/`、所有靜態頁、Dashboard、Simulator、`/api/integration/preflight`、`/api/integration/verify`、`/api/purchase`、`/api/verify`、`/api/stats` 及 `/api/simulate`。每個服務實例每 60 秒最多處理 120 個已授權 `/api/` 請求，超額回 429。健康檢查只有 GET `/health` 可匿名存取。CORS 不是授權機制。
- **D1 隔離**：`LocalReproDemoController` 在 `render-demo` profile 不載入，即使 profiles 同時包含 `local-repro-demo`；D1 測試碼與其 API 不會在正式展示 profile 暴露。只有本機 8083 profile 提供固定樣本與測試碼讀取。
- **MEDIUM OTP**：公開展示沒有簡訊／電子郵件 OTP 傳遞方式。MEDIUM 請求仍需有效 OTP，沒有測試碼 endpoint，驗證不會放行；完整 OTP 操作留在本機 D1 展示。
- **HTTPS**：正式頁面應使用 HTTPS；若前端以 HTTPS 載入，瀏覽器對 HTTP API 會被當作 mixed content 阻擋。前端 API URL、Dashboard/Simulator 與反向代理均須使用 HTTPS 或同源 HTTPS。
- **設定與個資**：只用合成展示資料；不得把 OTP、測試 profile、真實個資、密碼或秘密放入前端 bundle／公開日誌。限制 Dashboard 及測試頁的存取範圍。
- **狀態限制**：訂單／付款／會員／票券由瀏覽器端模擬資料管理，非跨使用者共用或交易權威儲存；公開部署不能宣稱正式售票、庫存一致性或真實防黃牛能力。

### 單一服務與分離部署成本比較

| 方案 | 必要變更／成本 | 優缺點 |
|---|---|---|
| Spring Boot 同源，`/stagey/` 子路徑 | 新增前端靜態資源封裝與路徑驗收；保持 FairTicket 根 `index.html` 不動；配置 HTTPS 與存取閘道。 | 一個服務入口、同源 API、少 CORS；但要處理靜態頁路徑衝突，前後端不能獨立部署。 |
| 前後端分離 | 前端靜態主機與後端服務兩處部署；配置公開 API base、精確 CORS、HTTPS 與存取控制。 | 前端部署輕量、可獨立更新；需管理兩個端點，跨 origin 設定及可用性依賴較多。 |

採用同源 `/stagey/` 單一服務；本次沒有建立公開服務或網址。建置與 smoke test 結果、尚未驗證範圍及 Render 欄位見 [V1.2 最終部署紀錄](final-deployment-v1.2.md)。

## D. FairTicket AI Dashboard／Simulator

本機整合後端：

- `http://127.0.0.1:8082/dashboard.html`
- `http://127.0.0.1:8082/simulator.html`
- `GET http://127.0.0.1:8082/api/stats`

Dashboard 將 STAGEY 付款前 `RISK_CHECK` 統計與舊購票及 Simulator 計數分開。Simulator 使用合成樣本，不能把其結果視為真實環境 AI 準確率。render-demo 部署 profile 下上述頁面及 API 均要求 Basic Auth；健康檢查除外。本機 8082 行為不變。

## E. 僅限本機的 V1.0-D1 重現展示

D1 使用明確 Spring profile、port 8083 與 loopback。只有在隔離本機展示時才使用：

```cmd
cd /d "C:\Users\ruiyu\OneDrive\文件\GitHub\STAGEY\backend\fairticket-ai-integration"
set SPRING_PROFILES_ACTIVE=local-repro-demo
java -jar target\fairticket-ai-1.0.0.jar
```

頁面：`http://127.0.0.1:8083/local-repro-demo`。Jar 需先由 Maven package 產生。該頁可讀取本機 fixture 測試碼，僅供固定合成樣本及原 OTP service 重現，不能代表 STAGEY 訂單／付款流程。不可啟用於一般後端或任何公開環境，勿公開測試碼。

## F. 期末報告本機備援

1. 預先在本機保留安裝完成的 repository、`node_modules`、`dist/` build 與本文件，不依賴未驗證的公開網址。
2. 前端啟動或後端不可用時，可只展示瀏覽器端模擬頁面；若切換到「課堂情境模擬」，明確說明它不是 FairTicket AI 後端判定。
3. 要演示 AI／OTP 時，使用本機 8082 整合服務；要重現固定合成樣本／測試 OTP 時，另依 E 啟動 8083 local profile。不要將 D1 說成完整購票交易。
4. 預備來源文件與已記錄的驗收結果作口頭備援；結果、風險等級及 OTP 不應宣稱每次固定重現。
5. 不清除瀏覽器 LocalStorage 作備援。若需要空白畫面，使用新的 browser profile 或不同 origin，先確認不會接觸原資料。
