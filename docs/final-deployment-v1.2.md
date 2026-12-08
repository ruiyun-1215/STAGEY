# STAGEY V1.2 最終部署與發布紀錄

日期：2026-12-08

分支：`feature/final-visual-polish`

開始時 HEAD：`2403f10e28ff5562890f809faf525cfcabad19dc`

部署 profile：`render-demo`

## 部署架構

Render Docker Web Service 以單一 Spring Boot 服務提供：

- Vite production build：`/stagey/`，入口為 `/stagey/`；HashRouter 保留 `#/...`，正式 base 為 `/stagey/`。
- 原獨立泳池入口：`/stagey/pool.html`。前端 build assets、lazy chunks、public 貼圖與 GLTF 資源一併放在 `static/stagey/`。
- 同源 FairTicket API：`/api/...`。前端 `antiScalpingService` 先移除設定值末端 `/`，再附加 `/api/integration/preflight` 或 `/api/integration/verify`；發布設定留空，因此不會產生重複 `/api`，也不會呼叫 localhost。
- `GET /` 在 `render-demo` 導向 `/stagey/`；`GET /health` 回傳不含版本、設定或秘密的 `{"status":"UP"}`。
- Docker runtime 由 `PORT` 綁定 `0.0.0.0`；Docker 啟動明確指定 `render-demo`。一般 `application.properties` 的 8082 與 `application-local-repro-demo.properties` 的 8083 不變。
- 建置保留現有 Node lockfile、Spring Boot 2.7.18、Java 21 與 Maven；使用 Docker build stage 生成並複製前端資源，不把 `dist/`、`target/`、`node_modules/` 或 JAR 加入 Git。

原始 FairTicket `static/index.html`、`dashboard.html` 與 `simulator.html` 未覆蓋。Vite 一般本機 build 仍使用 `./` base；正式 `/stagey/` 只在 `render-demo` build mode 使用。

## API 與公開存取控制盤點

本機服務現有端點：

| 路徑 | 用途 | render-demo |
|---|---|---|
| `POST /api/integration/preflight` | STAGEY FairTicket 風險檢查 | Basic Auth；API 限流 |
| `POST /api/integration/verify` | STAGEY OTP 驗證 | Basic Auth；API 限流 |
| `POST /api/purchase` | 原始測試購票 | Basic Auth；API 限流 |
| `POST /api/verify` | 原始測試 OTP 驗證 | Basic Auth；API 限流 |
| `GET /api/stats` | FairTicket 統計 | Basic Auth；API 限流 |
| `POST /api/simulate` | 合成資料 Simulator | Basic Auth；API 限流 |
| `/dashboard.html`、`/simulator.html`、`/index.html` | 原始 FairTicket 靜態頁 | Basic Auth |
| `/stagey/**`、`/pool.html` 等靜態頁 | STAGEY／獨立泳池資源 | Basic Auth |
| `/local-repro-demo`、`/local-repro-demo/api/**` | D1 fixture 與本機測試碼 API | Controller 不載入 |
| `GET /health` | 無敏感資訊 health check | 唯一匿名例外 |
| `GET /` | 根路徑導向 STAGEY | Basic Auth |

`RenderDemoAccessFilter` 在伺服器端檢查 HTTP Basic Authentication，預期帳密從 `STAGEY_DEMO_AUTH_USERNAME`、`STAGEY_DEMO_AUTH_PASSWORD` 讀取；缺少帳密、使用者名稱含冒號或密碼短於 16 字元會讓應用啟動失敗。比較使用固定時間 byte 比較，不記錄憑證。已授權 API 使用每服務實例每 60 秒最多 120 個請求的簡單總量上限，超額回 429。render-demo 不載入本機 CORS 設定，不依賴 CORS 或前端隱藏連結作為存取控制。

`LocalReproDemoController` 明確排除 `render-demo`，即使意外同時選入 `local-repro-demo` 也不載入。公開環境沒有 OTP 傳遞服務，不回傳測試碼；MEDIUM 驗證仍需有效 OTP，沒有 OTP 的一般使用者不能完成驗證，請求保持拒絕放行。完整 D1 OTP 重現只留在本機 8083。

以上是課堂展示存取保護，不是正式會員／身分認證，也不會將瀏覽器端訂單、退款、庫存或付款轉成伺服器權威資料。Basic Auth 為共用課堂憑證；不得用作商用售票平台保護。

## Render Web Service 設定

`render.yaml` 已提供可供 Render Blueprint 使用的免費 Docker Web Service 設定，未建立服務或啟動部署。

| 欄位 | 設定 |
|---|---|
| Repository | `ruiyun-1215/STAGEY` |
| Branch | `feature/final-visual-polish` |
| Runtime | Docker |
| Root Directory | `.`（repository root） |
| Dockerfile Path | `./Dockerfile` |
| Health Check Path | `/health` |
| Plan | `free` |
| Auto Deploy | 關閉 |
| Profile | Docker ENTRYPOINT 固定 `render-demo` |
| `STAGEY_DEMO_AUTH_USERNAME` | 必填，使用 Render Environment 設定 |
| `STAGEY_DEMO_AUTH_PASSWORD` | 必填，至少 16 字元，使用 Render Environment 設定 |
| `PORT` | Render 注入，應用以 `${PORT:8080}` 接收 |

不要把帳密寫入 YAML、程式碼、前端 build args、Git 或 Docker image。Render build 會使用 commit 上的檔案；本次禁止 commit/push，因此需先由 repository 維護者按既有流程提交並推送本次變更，才可在 Render 選用該分支。沒有公開網址或部署成功宣告。

## 建置與有限驗收結果

- `npm.cmd run build`：成功；TypeScript 與 Vite 6.4.6 build 通過（210 modules）。另以 `--mode render-demo` build 成功；保留既有 Three.js 593.50 kB chunk 提示，未為此調整效能或拆包。
- Maven package：`mvn -B -DskipTests package` 成功，使用 Java 21／Spring Boot 2.7.18；把 render-demo Vite build 暫時 staging 到 static/stagey 後封裝，JAR 確認含兩入口、lazy chunks、public 貼圖與 GLTF。staging source directory 已移除；沒有測試來源，Maven tests skipped。
- 本機 JAR 以 `render-demo` profile 在隔離 port 18084 啟動後 smoke 通過：`GET /health` 匿名回 `UP`；`GET /` 回 302 至 `/stagey/`；授權 `/stagey/` 為 200；36 個 dist 檔案全部 HTTP 200。
- 無 Authorization 的 `/stagey/`、FairTicket 靜態管理頁、`/api/stats`、integration／原始購票／verify／simulate 及 D1 OTP endpoints 均回 401；加 Authorization 後 `/api/stats` 回 200，D1 OTP endpoint 回 404。
- 從 STAGEY production 頁以相對 `/api/integration/preflight` 呼叫同源後端回 HTTP 200、LOW；沒有建立訂單或呼叫正式付款。瀏覽器首頁、歐美、日韓、座位、釋票、失物、會員 7 個 hash paths 及 `#/account` 刷新成功，未見 page errors。
- 本機 `application.properties` 與 D1 profile 的 8082／8083 設定未更動；最終唯讀 port check 看到 8082 與原 8080 有 listener，8083、5174 無 listener。未停止或修改既有程序。`static/stagey/` 生成 staging 已移除。
- Docker CLI 不存在，依要求未安裝；Docker image／container smoke 尚未驗證。Render 實際建置、HTTPS 與公開網址未執行。
- `git diff --check` 與最終 worktree／stash 狀態見最終回報；沒有 commit、push、stash 操作或部署。

## 原型限制

FairTicket LOW/MEDIUM/HIGH 是展示風險判定，不代表真實購票或防黃牛保證。公開 MEDIUM 流程沒有 OTP delivery，不可完成驗證。Dashboard/Simulator 使用合成資料。活動、訂單、付款、電子票、退票與會員資料仍是瀏覽器端模擬；不含正式身分驗證、資料庫或真實金流。
