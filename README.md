# STAGEY

STAGEY 是系統分析與設計課程的演唱會整合服務展示原型，示範從活動探索、座位視角、購票到退票釋票、失物招領及會員資料檢視的前端操作流程。STAGEY 並非拓元官方服務，也不是正式售票平台。

## 主要功能

- 歐美／日韓演唱會分類、活動詳情及場次選擇。
- 場館示意與座位視角。
- 一般購票、模擬付款、訂單及電子票券。
- 官方退票、原價釋票池與釋票購買示範。
- 失物公告、模擬認領與會員中心。
- 持續顯示的 Three.js 泳池首頁、六個入口、日夜介面及站內導覽。
- FairTicket AI 付款前風險檢查整合、Dashboard、Simulator 與本機 D1 重現頁。

## 技術架構

- 前端：React、TypeScript、Vite、React Router HashRouter、Three.js/WebGL、GSAP。
- 整合後端：Java 21、Spring Boot 2.7.18、Maven；提供 FairTicket AI API、Dashboard、Simulator 及 profile 限定的 D1 本機重現頁。
- 活動、訂單、付款、票券、退票及會員是瀏覽器端課堂模擬資料；不是伺服器權威交易或正式身分驗證。

## 本機啟動

需求：Node.js（符合 Vite 6 執行需求）、npm、Java 21 與 Maven。

1. 在專案根目錄安裝鎖定依賴並啟動前端：

   ```cmd
   npm.cmd ci
   npm.cmd run dev -- --host 127.0.0.1 --port 5174 --strictPort
   ```

   本機展示網址為 `http://127.0.0.1:5174/`；開發 `/api` proxy 預設轉送至 `http://127.0.0.1:8082`。若指定埠已被其他程序使用，不要停止該程序，改用可用埠啟動並以實際網址展示。

2. 如需 FairTicket AI 後端，另開終端機：

   ```cmd
   cd /d "C:\Users\ruiyu\OneDrive\文件\GitHub\STAGEY\backend\fairticket-ai-integration"
   mvn spring-boot:run
   ```

   後端預設綁定 `127.0.0.1:8082`。不啟動時，後端風險檢查會明確失敗且不放行；可選的「課堂情境模擬」明確不是 AI 或後端判定。

3. 建立正式前端檔案：

   ```cmd
   npm.cmd run build
   ```

   一般 build 輸出 `dist/`，包含 STAGEY `index.html` 及原始獨立 `pool.html`。Render Docker build 使用 `render-demo` mode，將前端放在 `/stagey/` 並由同一 Spring Boot 服務提供 `/api/...`。設定與驗收狀態見 [部署指南](docs/DEPLOYMENT_GUIDE.md) 及 [V1.2 最終部署紀錄](docs/final-deployment-v1.2.md)。

## 課堂展示限制

- 演唱會、票券、會員、訂單與庫存使用模擬資料；付款及退款不處理真實金流。
- 會員切換與實名代碼是固定示範身分，不是正式登入或真實實名認證。
- FairTicket AI 使用整合後端做示範風險判定，但不代表正式商用防黃牛安全能力；訂單與付款仍由瀏覽器端模擬系統管理。
- V1.0-D1 固定合成樣本只用於模型／OTP 服務重現，不是完整購票交易；Simulator 結果不可視為真實環境 AI 準確率。
- 不得將風險檢查通過解讀為訂單成立或付款成功。D1 測試碼讀取只允許使用明確啟用 `local-repro-demo` profile 的本機展示環境，不可公開部署。

## 重要文件

- [V1.1 最終整合與驗收紀錄](docs/final-integration-v1.1.md)
- [V1.2 部署準備指南](docs/DEPLOYMENT_GUIDE.md)
- [V1.2 最終部署紀錄](docs/final-deployment-v1.2.md) · [期末展示操作指南](docs/FINAL_DEMO_GUIDE.md)
- [Master Plan](docs/MASTER_PLAN.md) · [Changelog](docs/CHANGELOG.md)
- [API Contract](docs/API_CONTRACT.md) · [Test Plan](docs/TEST_PLAN.md)
- [Design System](docs/DESIGN_SYSTEM.md)
- [FairTicket V1.0-D／D1 整合紀錄](docs/anti-scalping-integration-v1.0-d.md)
- [V0.9-C 轉場紀錄](docs/visual-refinement-v0.9-c.md)
- [FairTicket AI 原始來源署名與整合說明](backend/fairticket-ai-integration/SOURCE-ATTRIBUTION.md)

## 來源與授權

泳池原始作品及 Three.js 移植來源、著作權與 MIT License 詳見 [LICENSE](LICENSE)；FairTicket AI 整合來源與未推定作者資訊詳見上述來源署名文件。STAGEY 不代表或聲稱與拓元有正式合作。
