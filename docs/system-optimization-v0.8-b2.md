# STAGEY V0.8-B2 — 載入效能與路由模組分割

## 目的

將功能頁面改為按路由載入，避免使用者進入非首頁時同時下載 Three.js 泳池場景；保留 React shell、hash routes、會員狀態和 V0.8-B1 persistent pool 生命週期。未變更業務規則、資料結構、LocalStorage keys 或依賴套件。

## 修改前架構

- `src/stagey/main.tsx` 以 `HashRouter` 啟動 React app。
- `App.tsx` 靜態匯入 concert、booking、ticket/order、seat-view、exchange、lost-found 與 member-center 頁面，令其程式碼進入 Stagey entry。
- `App.tsx` 和 `PoolScene.tsx` 從 `FloatingToys.ts` 匯入導覽資料；該模組同時依賴 Three.js。
- `PoolScene` 已 dynamic import `WaterApp`，但 component 在任何 route 都持續掛載，因此原本會在所有 route mount 後立即載入並初始化泳池。
- Seat view 的 `ArenaPreview` 原已使用 `React.lazy`；不改動其預覽觸發方式。
- Vite 沒有 `manualChunks` 設定。`WaterApp`、`FloatingToys` 和 `ArenaPreview` 共用 Three.js dependency。
- V0.8-B1 的 persistent pool、hidden/active 渲染暫停、恢復時尺寸同步、Canvas reuse 和 opacity-only route transition 均保留。

## 採用的策略與修改檔案

- `src/stagey/App.tsx`：將各功能 route component 以 module-scope `React.lazy` 定義。Suspense 只包住主內容的 `Routes`，header、共用會員切換、mini navigation 和持續掛載的 pool 不在 boundary 內。Route path、參數、`HashRouter` 和 `Routes key={member}` 未改。
- `src/stagey/components/PoolScene.tsx`：初次進入非首頁時等待 pool 被啟用才 dynamic import `WaterApp`。啟動後的初始化 effect 不依 route active 狀態重跑，因此切換功能頁不會 dispose/recreate canvas；active 狀態仍交由原有 `setActive` 機制處理。
- `src/stagey/scene/toyEntries.ts`：新增僅含導覽 label/path/color 的輕量模組，從 Three.js scene class 移出共用資料。
- `src/stagey/scene/FloatingToys.ts`：改為匯入分離後的導覽資料，玩偶幾何、材質及互動不變。
- `src/stagey/shell.css`：新增簡單置中的 route loading status，使用 shell 的既有日夜文字色彩，不新增動畫或 UI dependency。
- `docs/system-optimization-v0.8-b2.md`：本文件。

未修改 Vite 設定，也沒有新增套件或設定 `chunkSizeWarningLimit`。

## Build 比較

執行命令：`npm.cmd run build`。修改前與修改後的 TypeScript 編譯及 Vite production build 均成功。

| Chunk | 修改前 (kB / gzip kB) | 修改後 (kB / gzip kB) |
|---|---:|---:|
| Stagey entry | 423.19 / 139.14 | 346.99 / 117.11 |
| `FloatingToys` / Three.js dependency chunk | 601.13 / 155.89 | Three.js shared chunk: 593.50 / 152.63 |
| `WaterApp` | 393.93 / 90.68 | 400.36 / 93.09 |
| `ArenaPreview` | 24.66 / 6.98 | 24.69 / 7.00 |
| 導覽資料 | 原併入 Three.js chunk | 1.10 / 0.65 |
| Stagey CSS | 15.77 / 3.85 | 8.11 / 2.30 |

修改後產生的功能頁 JS chunks：

| Route module | kB / gzip kB |
|---|---:|
| `ConcertsPage`（演唱會列表及詳情共用） | 9.56 / 3.54 |
| `BookingPage` | 5.45 / 2.38 |
| `TicketsPage` | 3.80 / 1.72 |
| `OrderPage` | 4.71 / 2.01 |
| `SeatViewPage` | 12.57 / 5.57 |
| `TicketExchangePage` | 9.30 / 3.34 |
| `LostFoundPage` | 8.89 / 3.31 |
| `MemberCenterPage` | 9.39 / 3.48 |
| 共享 `orderStore` | 8.61 / 3.66 |
| 共享 `concerts` | 1.86 / 0.80 |

Stagey entry 減少 76.20 kB（約 18.0%），gzip 減少 22.03 kB（約 15.8%）。功能頁分拆成小型 route chunks；直接開啟功能 route 時不再啟動泳池，Three.js／`WaterApp` 仍只在首頁 pool 被啟用或 seat view 3D 預覽被要求時載入。上述是 build 產物大小，並非瀏覽器網路追蹤的逐頁傳輸量。

Three.js 保持為單一 shared chunk，供 `WaterApp` / `FloatingToys` 和按需載入的 `ArenaPreview` 共用。未加入手動 chunk 規則，避免切割共用 runtime 或引入初始化順序、重複載入和 circular chunk 風險。

## 驗證結果與尚存限制

- 修改前：`npm.cmd run build` 成功，207 modules transformed。
- 修改後：`npm.cmd run build` 成功，208 modules transformed。
- 修改前後都存在 Vite 的大 chunk 警告。修改後 `three.module` 為 593.50 kB；未調高警告門檻，因 Three.js 目前仍是實際共用依賴。
- `git diff --check` 通過。
- Production preview 瀏覽器驗證：直接載入 booking hash route 時無 pool canvas；座位視角 route 可用；上一頁／下一頁可返回相應 route；回首頁後再切出並返回，pool canvas identity 保持不變。
- 沒有執行購票、付款、退票、認領等業務操作，也未做跨分頁或 LocalStorage 資料相容性測試。中文 IME、DEMO-A/B 跨頁一致性、夜間模式、鍵盤暫停、水波互動、window/tab 隱藏恢復及獨立 `pool.html` 尚未在本次瀏覽器手動驗收。

## 可能的回歸風險

- 動態載入頁面依賴部署環境可正確提供各 route chunk；初次請求期間只在主內容區顯示 status。
- Three.js 仍是超過 500 kB 的獨立 chunk；這是保持兩種 3D 功能共享依賴的取捨，而非可移除的重複下載。
- 本次瀏覽器驗證只涵蓋導航與 canvas identity，不能替代票券、訂單、會員、LocalStorage 舊版資料及跨分頁同步測試。

## 本機手動驗收清單

1. 直接開啟 `#/concerts`、`#/concerts/:id`、`#/concerts/:id/booking`、`#/tickets/:ticketId`、`#/orders/:orderId`、`#/seat-view`、`#/exchange`、`#/lost-found`、`#/account`，確認 route 和參數照常工作。
2. 由首頁點選導覽、瀏覽器上一頁／下一頁及重新整理 hash URL，確認導覽與 query parameters（例如 concert region）維持。
3. 從功能頁首次返回首頁，確認 pool 正常載入；之後在首頁與功能頁往返，確認同一 Canvas 保持掛載、隱藏時停止渲染、返回時正確同步尺寸且無非等比例縮放。
4. 確認 header、會員切換及迷你導覽在 route chunk 載入期間仍可操作，loading 狀態符合日間／夜間介面。
5. 不改寫現有資料地驗證 DEMO-A / DEMO-B、搜尋分類與中文 IME、模擬購票／付款／限購、電子票與訂單、官方退票釋票池、認領紀錄／通知、座位照片審核及跨分頁同步。
6. 驗證日夜模式、玩偶 hover、波紋、空白鍵暫停、切換 browser tab 和尺寸變更後的 pool 恢復。
7. 開啟原始 `pool.html`，確認 standalone 渲染、控制項、互動及作者資訊未變。
