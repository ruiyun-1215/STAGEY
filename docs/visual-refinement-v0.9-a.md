# STAGEY V0.9-A — Global Visual Design System and UI Foundation

日期：2026-12-07  
分支：`feature/visual-refinement`  
基線：`9b9c46c`

## 原始視覺問題

- Header、一般頁面、泳池與功能頁各自使用硬編碼色彩；日間偏灰白，夜間採另一組深灰值，缺少一套語意一致的 surface、text、action、focus 及狀態色。
- Header 導覽、會員原生 select、主題按鈕的層級與互動狀態不一致，迷你泳池的框線、active/focus 樣式也較弱。
- 功能頁表單按鈕、欄位、卡片、提示及狀態沿用分散的樣式。`.concert-page input` 的通用滿寬規則會把 checkbox 拉成欄位；讓票頁 checkbox label 未套用購票表單的 flex 規則，造成勾選框與文案分離。
- 英文字體由 `index.html` 載入 Google Fonts；繁體中文顯示依賴 fallback，並增加外部字體請求。
- 較長的訂單/票券/認領 ID 缺少全站一致的換行保護；部分窄版排版主要依功能頁自有規則。

## 品牌方向與 Tokens

在既有 STAGEY.、品牌標語、泳池藍及六個黏土入口上，採克制的 premium playful / modern editorial / soft-clay 方向：功能內容以清楚的文字階層、柔和 surface、細邊框及輕微互動為主，不新增裝飾性 UI 套件或改動泳池美術。

`shell.css` 建立 `.stagey-app` 共用語意 tokens，night theme 僅覆寫相同 token：

- Page `#F7F8F4`；surface `#FFFFFF`；raised surface `#FFFFFF`
- Primary text `#173B50`；secondary `#456373`；muted `#637987`
- Border `#D2DEE1`；action `#2F718A`；hover `#245A70`；focus `#438DAA`
- Night page `#101C29`；surface `#1C3042`；raised surface `#243B4E`
- Night text `#E6F0F3`；secondary `#B3C5CE`；muted `#9BB0BC`；action/focus `#B8E3EE`
- Success/warning/error、disabled、六類功能識別色、radius、spacing、shadow、content width 及 160ms UI transition 同樣使用 tokens。

所有介面使用本機系統字型 stack（Aptos / Segoe UI / Microsoft JhengHei / Noto Sans TC）；移除 Stagey entry 的 Google Fonts 請求。`pool.html` 保持獨立，未修改其原本樣式或行為。

## 共用元件與響應式策略

- Header：保留原有 route labels、全站共享會員 selector 及日夜切換；加入 class hooks、統一 active/hover/focus；窄版導覽換行，避免與會員/主題按鈕互疊。
- Sidebar：保留 `toyEntries`、六個入口、emoji、route 與 CSS-only 導覽；統一 surface/border、active/hover/focus 及返回首頁連結。
- Controls：按鈕不預設滿版；文字欄位/select 保持欄寬，checkbox/radio 固定 16px 並以 flex label 對齊。Disabled、pressed、focus、alert、empty/loading、tabs 和 cards 使用一致 token。
- Cards/metadata：共用 border、radius、muted text、輕量 shadow 與克制 hover；保留原有 DEMO 說明與業務狀態文字。
- 長識別碼允許 `overflow-wrap:anywhere`，避免擠出窄版內容區。
- Header 以 860px 換行，子頁 Sidebar 以原有 720px breakpoint 轉為上方導覽網格；表單/卡片沿用頁面既有 400–1000px 自適應斷點。
- UI 控制項使用 160ms 明確 transition，不設全域 `transition: all`；延續原泳池 theme transition 與 reduced-motion 支援。
- 不新增或修改 theme LocalStorage key；不修改購票/付款/退款/認領規則、資料結構、路由、IME composition、React.lazy/Suspense、Canvas/RAF lifecycle 或 standalone pool。

## 實際修改檔案

- `index.html`：移除 Stagey entry 的 Google Fonts CDN links。
- `src/stagey/App.tsx`：為 Header 導覽與共享會員 selector 加上樣式 hooks，無會員狀態或操作邏輯變更。
- `src/stagey/shell.css`：加入 semantic tokens、共用 shell/header/sidebar、字體、focus、breakpoint 及 reduced-motion 規範；未改 Three.js/Canvas 樣式與生命週期。
- `src/stagey/pages/concerts.css`：功能頁 controls、cards、tabs、status/error、ID 換行及 checkbox/radio 固定尺寸。
- `src/stagey/pages/memberCenter.css`：會員服務色引用功能識別 tokens。
- `docs/DESIGN_SYSTEM.md`：保留既有泳池/品牌規範並新增 V0.9-A UI foundation。
- `docs/visual-refinement-v0.9-a.md`：本次範圍、結果及後續交接。

## Build 與瀏覽器驗證

- `npm.cmd run build`：TypeScript 與 Vite production build 成功（209 modules）。保留原有 Three.js shared chunk >500 kB 提示；未調整 warning threshold。
- `git diff --check`：通過。
- Browser（本機 Vite development server）：1440、1024 附近、768、375px 抽樣；各頁 document scroll width 未超過 client width。整合瀏覽器採 DPR 約 0.667，1024px 模擬讀值約 1025px。
- Header/Sidebar：確認 6 個功能入口、窄版排版及 member selector；切換 DEMO-B、日夜模式成功。
- Canvas identity：Home → feature → Home 之間同一個 canvas 節點保留，六個首頁功能連結仍存在。
- 購票：`STG001 / SES001` 表單載入；checkbox 寬高 16×16px、label 為 flex，沒有與文案分離；未提交購票/付款。
- 讓票：模擬實名 checkbox 為 16×16px 且與 label 對齊；未執行退款或購買。
- 失物認領：可認領的 LF001 表單顯示正常，checkbox 16×16px 且 flex 對齊；未送出認領。LF003 原本處理中且申請按鈕 disabled，規則未變。
- 會員中心：My STAGEY 頁面及服務卡片正常顯示。
- 中文搜尋：搜尋「臺北」正常輸入並顯示 5 筆場次；未以此取代作業系統原生 IME 的手動 composition 測試。
- `pool.html`：頁面啟動、單一 Canvas、help panel 及 lil-gui 存在，無 page error。
- 本次瀏覽器抽樣沒有觀察到新增 JavaScript page error。瀏覽器頁面 screenshot 工具結果僅回傳窄圖，故 responsive overflow/元件尺寸以 DOM/viewport measurements 驗證，非完整人工視覺簽核。

## 尚未驗證與限制

- 未逐一操作所有購票、付款、退款、釋票、照片審核、認領與通知業務流程；本階段刻意避免寫入 DEMO 資料。
- 尚未用實體手機/多瀏覽器/高 DPR 裝置驗收；中文原生 IME 組字與輔助科技實測待手動確認。
- 夜間模式依 DOM/token 與頁面實際切換確認，未完成逐頁色彩對比度儀器量測。
- Existing Vite Three.js chunk-size warning remains; not part of this visual task.

## 後續銜接

- V0.9-B：只進行泳池首頁的美術、水波、光影、玩偶細節 refinement；保持目前六入口、Canvas identity、WaterApp lifecycle、WebGL 限制及 `prefers-reduced-motion` 行為。先依真實 viewport 截圖核對構圖，不改業務頁面。
- V0.9-C：另行處理泳池縮至左側與返回首頁的自然轉場；先定義非等比例縮放及 reduced-motion 行為，避免 remount persistent Canvas 或改動 RAF/resize lifecycle。
- 本次完成 V0.9-A 後停止，不開始 B/C。
