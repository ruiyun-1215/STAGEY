# STAGEY V1.1 最終整合、Release Candidate 與部署準備

日期：2026-12-08  
分支：`feature/final-visual-polish`  
驗收基準 HEAD：`47c12bba6db2f32f4d9243b8a37804f17b37af83`

## 結論摘要

本階段以實際程式碼及既有驗收紀錄為準，不代表重新執行完整功能矩陣。未建立訂單、未送出購票／OTP API 請求、未清理任何瀏覽器資料、未建置或部署公開服務。產品程式只補上課堂展示限制提示；未更動交易、防黃牛模型、門檻、OTP、LocalStorage keys、Canvas、Shader、幾何或動畫。

V1.1 課堂展示 RC 可在本機展示流程運作；正式公開部署尚未就緒。公開前必須先處理後端 API、Dashboard、Simulator 的存取控制、正式 API URL／HTTPS／CORS，以及部署建置與靜態路由的實測。

## Repository 狀態與程序

- 開始檢查時位於 `feature/final-visual-polish`，HEAD 為 `47c12bba6db2f32f4d9243b8a37804f17b37af83`，工作區乾淨。
- `stash@{0}` 為 `WIP V0.9-B2 visual refinement before anti-scalping integration`；僅讀取 stash 清單，未 apply、pop、drop 或清除。
- 未切換分支、commit、push、merge、操作使用者既有服務或清除瀏覽器資料。
- V0.9-B2 與 V0.9-C 的既有成果依使用者接受狀態保留；沒有追加視覺或動畫優化。

## 核心功能：程式碼檢查與既有證據

狀態標籤：**程式碼檢查**＝檢閱目前實作，未在本階段操作；**先前驗收證據**＝採用既有 V1.0-D/D1 或 V0.9-C 紀錄；**本階段操作**＝本紀錄後續明確記載的實際命令／瀏覽器操作；**尚未驗證**＝不據程式推論為通過。

| 範圍 | 本階段結果 | 狀態 |
|---|---|---|
| 六入口及導覽 | 歐美、日韓→`/concerts?region=western/asian`；座位視角→`/seat-view`；官方讓票→`/exchange`；失物招領→`/lost-found`；會員中心→`/account`。Header、mini-pool Sidebar 與首頁共用 `toyEntries`；路由由 HashRouter 提供。 | 程式碼檢查；隔離 Preview 瀏覽器 snapshot 顯示六入口；本輪實際操作 Header、Sidebar 至活動／座位及會員頁。首頁漂浮連結因持續位移無法穩定 pointer click，保留人工驗收。 |
| 演唱會／座位 | 活動列表、詳情、場次及購票使用同一 fixtures/service；座位視角由活動、場次、場館參數解析，票區價格與存量源自同一票務 fixtures。 | 程式碼檢查；本階段未逐筆操作。 |
| 一般購票 | 預設 `backend`。先驗證票區、場次、張數、同意及本機限購／庫存，再呼叫 FairTicket；只有 LOW 或有效 OTP 才提供 quote。HIGH、身分拒絕、API 錯誤不建立訂單。quote、建立訂單、模擬付款是分開步驟。 | 程式碼檢查；V1.0-D 有實際 LOW 一般購票、模擬付款成功／失敗、取消與票券證據。此輪未重送 POST。 |
| 訂單／會員／票券 | 訂單資料在現有瀏覽器端儲存；按會員持有量分開，已付款訂單衍生電子票券。 | 程式碼檢查；V1.0-D 曾於隔離的 `127.0.0.1:4173` 驗證會員隔離及票券，不代表本次資料矩陣。 |
| 退票／釋票 | 符合示範條件的本人票券可模擬退票，原票失效並以原價進入釋票池；釋票購買亦呼叫相同 FairTicket preflight，MEDIUM 需 OTP，付款仍為模擬。 | 程式碼檢查；V1.0-D 有退票、釋票 pool 與會員隔離證據。OTP 後釋票付款成功端到端仍是先前未完成項，本階段未補測。 |
| 失物招領 | 失物 fixtures 與本機 claim store 管理查詢、認領記錄及示範通知。 | 程式碼檢查；本階段未提交認領或寫入資料。 |
| 深層路由／重新整理 | HashRouter 路由放在 `#` 後，服務器不需對每個 hash path 設 SPA rewrite；檢查路由表有首頁、購票、訂單、票券、座位、釋票、失物、會員及 fallback。 | 程式碼檢查；本輪隔離 Preview 直接載入並重新整理 `#/account` 成功，未逐一路由測試。 |
| 主題及資料保存 | 日夜狀態由 React 管理，不新增主題 LocalStorage key；原訂單、會員、失物及相片 keys 未修改。 | 程式碼檢查；未載入或修改任何既有瀏覽器資料。 |

未為每個活動、票種、會員或欄位建立矩陣；本輪沒有破壞性資料測試。

## FairTicket AI 相容性

- 一般購票和官方釋票共用 `antiScalpingService`，呼叫 `POST /api/integration/preflight`；MEDIUM 使用 `POST /api/integration/verify`。
- 前端預設 FairTicket 後端模式；後端不可連線、逾時、HTTP／JSON 格式錯誤或未知決策均明確失敗，不自動降級放行。HIGH 與身分拒絕不產生訂單 quote。
- Dashboard 顯示 STAGEY `RISK_CHECK` counters，並將它們與舊購票、Simulator 的計數區隔；風險通過不是付款成功。
- D1 controller 由 `@Profile("local-repro-demo")` 限定，該 profile 綁定 `127.0.0.1:8083`；正常後端使用 `127.0.0.1:8082`。本機測試碼讀取器是 package-private，透過 profile 限定頁面使用。不要在公開環境啟用該 profile。
- Isolation Forest V3、資料生成方式、LOW/MEDIUM/HIGH 門檻、風險規則、OTP 行為與原始來源未更動。本輪沒有重跑 V1.0-C/D/D1 完整矩陣。
- **先前驗收證據**：V1.0-D/D1 文件記錄實際後端 API、LOW/MEDIUM/HIGH、OTP 錯誤／成功／重放／過期、Dashboard 與 Simulator 操作等。測試分別有明確適用範圍；D1 fixture 不等同 STAGEY 完整訂單交易。不得將其誤報為本階段重新實測。

## WebGL、轉場及視覺保留

程式碼檢查確認 App 仍將單一 `PoolScene` 常駐於首頁容器，路由切換以 hidden/inert 與 active 控制，不建立替代 Canvas；隔離瀏覽器保存的 Canvas element 在首頁至活動及座位路由後仍為同一個 connected element。既有 `WaterApp`、單一 RAF、ResizeObserver、visibility、pause/resume、reduced-motion、GSAP cleanup、原始 `pool.html` 與來源署名均未修改。V0.9-C 紀錄保有既有轉場實作與限制。本階段未重跑 FPS/DPR/GPU 測試，也未作視覺或動畫調整。

## 實際修正及檔案

- `README.md`：改為 STAGEY 專案介紹、啟動方式、Demo 限制、來源署名及文件入口。
- `docs/final-integration-v1.1.md`：本文件。
- `docs/DEPLOYMENT_GUIDE.md`：本機、build/preview、V1.2 方案、FairTicket 工具、D1 與備援說明。
- `docs/MASTER_PLAN.md`、`docs/CHANGELOG.md`、`docs/API_CONTRACT.md`、`docs/TEST_PLAN.md`：追加 V1.1 實況，不刪除舊紀錄。
- `src/stagey/App.tsx`：共用 footer 增列活動、會員、票券、訂單／付款為模擬資料及 AI 安全能力限制。
- `backend/fairticket-ai-integration/src/main/resources/static/dashboard.html`、`simulator.html`：明示合成樣本及非真實環境 AI 準確率。

未修改 package／鎖定檔、Vite proxy、Java backend、原模型、交易邏輯、LocalStorage keys、Canvas／Shader／幾何／動畫或 `pool.html`。

## Build、Git 與瀏覽器結果

此節於本階段指定檢查完成後填寫；只有實際命令或操作的結果標為「本階段操作通過」。歷史驗收僅引用上文「先前驗收證據」。

- `npm.cmd run build`：**本階段操作通過**；`tsc` 成功，Vite 6.4.6 build 210 modules，輸出 `dist/index.html`、`dist/pool.html` 與 assets；保留 `three.module` 593.50 kB chunk warning，未調高警告門檻或拆包。
- `git diff --check`：**本階段操作通過**。結束狀態見最終 Git 檢查。
- 瀏覽器 smoke：**部分通過**。本次建立獨立 Vite Preview `127.0.0.1:4174`（HTTP 200）與不同 origin，不觸發訂單／API、不操作或清除原 origin 資料。瀏覽器顯示 `document.hidden=false`；Header→活動、Sidebar→日韓分類及座位、Header→會員、`#/account` 重新整理、日夜切換皆成功；活動頁和座位頁 Header／Sidebar 可用；同一 Canvas 在未整頁重載的路由切換中保持連接與 identity。首頁六個漂浮入口有出現在 accessibility snapshot，但 Playwright pointer click 因它們持續位移而無法穩定，沒有反覆重試，需人工確認。
- 手機 smoke：請求 375px viewport 後，工具回報 CSS `clientWidth=540`，非預期 375；在可觀測 540px 下導覽至失物／會員成功且 `scrollWidth=clientWidth=540`。375px 實際 viewport 操作仍未驗證。
- API：本輪未送 preflight／OTP／建單／付款請求。Build 時未設定 `VITE_FAIRTICKET_API_BASE_URL`，bundle 使用同源 `/api/...`；Preview 沒有 Vite dev proxy。由 build 輸出檢查，沒有 app-level `127.0.0.1` 或 Windows 路徑；production bundle 中僅找到 React Router 套件的通用 `localhost` URL fallback，不是 FairTicket API target。公開 API 設定仍待配置及驗證。
- stash：結束確認仍為 `stash@{0}` 原項目，未操作。
- 本次建立的 Preview 服務已停止；原有 8082 服務未停止或修改。

## 未實際驗證與展示限制

- 本階段未做真實一般購票或釋票 preflight／OTP／建單／模擬付款端到端；沿用 V1.0-D/D1 的明確驗收紀錄，不重述為本輪結果。
- LocalStorage 舊版 payload 全矩陣、訂單跨頁全流程、所有失物互動、實際公開部署、HTTPS、公開 CORS 與部署主機存取控制未測。
- Homepage toy links 的真實 pointer 命中／桌面轉場視覺及精確 375px 行動 viewport 未實測；可依最精簡人工驗收確認。Playwright 首次點擊移動中的首頁入口因元素不穩定逾時，後續改以穩定的 Header／Sidebar 驗證路由，未以程式 dispatch 偽造點擊。
- V1.0-D1 的 seed 固定合成樣本只供模型及 OTP service 重現，不代表實際 STAGEY 交易；Simulator 結果不代表真實購票環境 AI 準確率。
- STAGEY 是課堂原型：活動／票券／訂單為模擬資料；付款不接金流；會員與實名代碼是示範身份；風險判定不是商用防黃牛保證；訂單及付款仍由瀏覽器端模擬資料管理。

## 最精簡人工驗收

1. 在前景瀏覽器從首頁逐一點六入口，再以 Sidebar 返回／切換；確認 hash、主要內容及首頁 Canvas 仍可互動。
2. 切日夜模式，確認活動詳情及座位視角的場次／票區連動；用一個一般購票情境實際取得後端風險回應。若只得到風險通過，勿稱為付款成功；除非明確想寫入隔離測試資料，不要按建單／付款。
3. 到退票／釋票、會員訂單／票券與失物頁只讀檢視現有示範記錄；不可清除或覆寫使用者資料。
4. 確認 Dashboard 的付款前風險統計與 Simulator 計數分開；D1 僅在隔離本機 profile 演示，勿將測試碼或端點對外公開。
5. 窄螢幕檢查主要入口可點擊、無遮擋及水平溢出；使用 `prefers-reduced-motion` 檢查入口仍可導覽。

## Release Candidate 判定

可作為**本機課堂展示 RC**：建立前端 build 通過且依上述精簡流程人工確認前景入口、導覽及可展示流程。未宣告每個業務分支重新驗收。

**不具備公開上線條件**：後端 API、舊購票／Simulator endpoints、Dashboard／Simulator 未見認證或授權控制；服務預設 loopback 綁定、僅列本機 CORS origins、未配置公開 HTTPS/API URL／公開 CORS。這些必須在 V1.2 部署前處理及測試。完成本階段後停止，等待人工驗收，不開始 V1.2 實作。
