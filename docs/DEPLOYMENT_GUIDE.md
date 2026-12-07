# STAGEY 本機展示與 V1.2 部署準備

此文件描述目前 repository 中已存在的命令與設定，以及尚未執行的 V1.2 部署方案。沒有已驗證的公開網址，也沒有在此階段建立外部服務或部署。

## A. 本機開發展示

需求：Node.js（符合 Vite 6 執行需求）、npm、Java 21、Maven。

終端機一：由專案根目錄啟動前端；Vite 預設為 5173，`vite.config.ts` 的 `/api` dev proxy 預設轉送至 `http://127.0.0.1:8082`。

```cmd
cd /d "C:\Users\ruiyu\OneDrive\文件\GitHub\STAGEY"
npm.cmd ci
npm.cmd run dev
```

終端機二：啟動整合後端（預設只綁 loopback，不供外部網路存取）。

```cmd
cd /d "C:\Users\ruiyu\OneDrive\文件\GitHub\STAGEY\backend\fairticket-ai-integration"
mvn spring-boot:run
```

Vite proxy 目標可用 `FAIRTICKET_API_TARGET` 覆寫，例如 `http://127.0.0.1:8082`。不要為此停止任何既有服務。若 API 未啟動，FairTicket 風險檢查應明確錯誤而不是放行。

## B. Production Build／Preview

正式前端編譯輸出為 repository 根目錄 `dist/`，Vite 建置含 `index.html` 與原始獨立 `pool.html` 兩個入口。HashRouter 將頁面路由放在 `#` 後；資源採相對 base `./`。

Production/Preview 的 API URL 是**建置時**由 `VITE_FAIRTICKET_API_BASE_URL` 注入 `import.meta.env`。空值時前端以相對 URL `/api/...` 請求同源；Vite 的 `FAIRTICKET_API_TARGET` dev proxy 不會自動存在於 `vite preview` 或靜態主機。

本機驗證建置／Preview（只適用本機，不可把 loopback URL 用於公開前端）：

```cmd
cd /d "C:\Users\ruiyu\OneDrive\文件\GitHub\STAGEY"
set VITE_FAIRTICKET_API_BASE_URL=http://127.0.0.1:8082
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

此設定只在新建置的前端 bundle 生效。分離 origin 時，後端 CORS 必須精確允許 Preview／正式前端 origin。若同源部署，留空 API base，並讓 `/api` 到達後端。

## C. V1.2 公開部署待執行方案

### 建議：單一 Spring Boot 服務，同源、以 `/stagey/` 掛載前端

目前 Spring Boot 已提供 API，並有 FairTicket 原始靜態頁。若以 Vite `dist` 的 `index.html` 直接覆蓋 `src/main/resources/static/index.html`，會覆蓋既有 FairTicket 首頁；不可照此操作。

建議後續先驗證一個小型封裝方案：將 Vite build 內容置於 Spring 靜態資源的 `static/stagey/` 子目錄，從 `/stagey/` 進入，保留 root `static/index.html`、`dashboard.html`、`simulator.html` 與 `pool.html`，不可刪除或覆寫原檔。需先驗證兩個入口及 `./assets` 相對資源路徑、`/stagey/pool.html`、`/api` 相對請求和 hash 路由。此 repository 尚未設定該 packaging／URL mapping，尚未實測成功。

若確認可行，前端空的 `VITE_FAIRTICKET_API_BASE_URL` 可同源呼叫 `/api`，不需公開 CORS allow-list；但仍需正式 HTTPS、合理的服務 bind address/port，以及 Dashboard、Simulator 和危險測試端點的公開存取限制。現有 `application.properties` 預設 `server.address=127.0.0.1`、`server.port=8082`，不是對外服務設定。

### 另一方案：前端靜態主機＋獨立後端服務

將 `dist/` 部署到靜態主機，建置時設 `VITE_FAIRTICKET_API_BASE_URL=https://<實際後端網域>`；後端設 `FAIRTICKET_CORS_ALLOWED_ORIGINS=https://<實際前端網域>`，並配置 HTTPS、對外 bind／port。`<...>` 是設定佔位符，非已存在網址。需維護兩個部署目標、兩組環境設定及 CORS；好處是前端與後端可獨立發布及擴縮，但要驗證跨 origin 及靜態主機同時提供 `index.html`、`pool.html`。

### 必須完成的公開部署阻擋項

- **存取控制**：程式檢查未見 Dashboard、Simulator、整合 preflight/verify、原始 `/api/purchase`、`/api/verify`、`/api/simulate` 有正式登入／授權。正式公開前，需透過應用層授權或前置閘道限制到必要使用者；尤其 Simulator 與購票測試 API 不得任意公開。CORS 不是認證或授權。
- **D1 隔離**：不得在公開服務啟用 `local-repro-demo`。該 profile 會暴露 `/local-repro-demo`、固定合成樣本與本機測試 OTP 讀取；目前 profile 預設綁 `127.0.0.1:8083`，仍不可把它當成可公開的安全控制。
- **HTTPS**：正式頁面應使用 HTTPS；若前端以 HTTPS 載入，瀏覽器對 HTTP API 會被當作 mixed content 阻擋。前端 API URL、Dashboard/Simulator 與反向代理均須使用 HTTPS 或同源 HTTPS。
- **設定與個資**：只用合成展示資料；不得把 OTP、測試 profile、真實個資、密碼或秘密放入前端 bundle／公開日誌。限制 Dashboard 及測試頁的存取範圍。
- **狀態限制**：訂單／付款／會員／票券由瀏覽器端模擬資料管理，非跨使用者共用或交易權威儲存；公開部署不能宣稱正式售票、庫存一致性或真實防黃牛能力。

### 單一服務與分離部署成本比較

| 方案 | 必要變更／成本 | 優缺點 |
|---|---|---|
| Spring Boot 同源，`/stagey/` 子路徑 | 新增前端靜態資源封裝與路徑驗收；保持 FairTicket 根 `index.html` 不動；配置 HTTPS 與存取閘道。 | 一個服務入口、同源 API、少 CORS；但要處理靜態頁路徑衝突，前後端不能獨立部署。 |
| 前後端分離 | 前端靜態主機與後端服務兩處部署；配置公開 API base、精確 CORS、HTTPS 與存取控制。 | 前端部署輕量、可獨立更新；需管理兩個端點，跨 origin 設定及可用性依賴較多。 |

目前推薦先在 V1.2 驗證**同源 `/stagey/` 單一服務**，因 API 可相對呼叫且可避免公開 CORS；這只是最低部署元件數建議，不代表現有 JAR 已支援或已成功部署。若課程 hosting 不支援自訂 Spring Boot 靜態 packaging／閘道存取限制，再採用分離部署。

## D. FairTicket AI Dashboard／Simulator

本機整合後端：

- `http://127.0.0.1:8082/dashboard.html`
- `http://127.0.0.1:8082/simulator.html`
- `GET http://127.0.0.1:8082/api/stats`

Dashboard 將 STAGEY 付款前 `RISK_CHECK` 統計與舊購票及 Simulator 計數分開。Simulator 使用合成樣本，不能把其結果視為真實環境 AI 準確率。公開部署前，上述頁面及其資料 API 必須限制存取；目前未見應用程式層公開授權控制。

## E. 僅限本機的 V1.0-D1 重現展示

D1 使用明確 Spring profile、port 8083 與 loopback。只有在隔離本機展示時才使用：

```cmd
cd /d "C:\Users\ruiyu\OneDrive\文件\GitHub\STAGEY\backend\fairticket-ai-integration"
set SPRING_PROFILES_ACTIVE=local-repro-demo
java -jar target\fairticket-ai-1.0.0.jar
```

頁面：`http://127.0.0.1:8083/local-repro-demo`。Jar 需先由 Maven package 產生；本階段不重建 Java。該頁可讀取本機 fixture 測試碼，僅供固定合成樣本及原 OTP service 重現，不能代表 STAGEY 訂單／付款流程。不可啟用於一般後端或任何公開環境，勿公開測試碼。

## F. 期末報告本機備援

1. 預先在本機保留安裝完成的 repository、`node_modules`、`dist/` build 與本文件，不依賴未驗證的公開網址。
2. 前端啟動或後端不可用時，可只展示瀏覽器端模擬頁面；若切換到「課堂情境模擬」，明確說明它不是 FairTicket AI 後端判定。
3. 要演示 AI／OTP 時，使用本機 8082 整合服務；要重現固定合成樣本／測試 OTP 時，另依 E 啟動 8083 local profile。不要將 D1 說成完整購票交易。
4. 預備來源文件與已記錄的驗收結果作口頭備援；結果、風險等級及 OTP 不應宣稱每次固定重現。
5. 不清除瀏覽器 LocalStorage 作備援。若需要空白畫面，使用新的 browser profile 或不同 origin，先確認不會接觸原資料。
