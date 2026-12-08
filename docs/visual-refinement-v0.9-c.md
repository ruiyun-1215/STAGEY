# STAGEY V0.9-C — 絲滑轉場與操作流暢度

日期：2026-12-08

## 初始狀態

- 分支：`feature/final-visual-polish`
- 修改前 HEAD：`752aa12a14e16e2acf95a2efc3abab6163c96a94`
- 修改前工作區乾淨；沒有切換分支或建立提交。
- `stash@{0}` 為 `WIP V0.9-B2 visual refinement before anti-scalping integration`，本階段未套用、刪除或修改 stash。

## 現有路由與泳池架構

- 入口使用 `HashRouter`；`App` 以同一個 `PoolScene` 元件常駐呈現首頁，只在非首頁時用 `hidden`/`inert` 隱藏並以 `active` 停用場景。六個首頁連結與 Sidebar 連結沿用 `toyEntries` 和現有 hash 路由。
- 功能頁以同一個 workspace 內的 mini-pool Sidebar 與 `main/Routes` 呈現；演唱會、座位、讓票、失物及會員路由和購票子路由均沿用原設定。
- 原 `usePoolTransition` 僅淡入路由目的端，沒有首頁泳池至 Sidebar 的共享元素銜接。`usePageEntrance` 已提供 pathname 改變時約 250ms 的內容淡入/小幅位移，本階段保留。
- `WaterApp` 持有唯一 Three.js renderer/Canvas 與單一既有 RAF；路由停用、頁籤可見性、ResizeObserver、主題、手動暫停及 standalone `pool.html` 均由現有 lifecycle 管理。

## 動畫實作

- 只在桌面（寬度大於 720px）、使用者明確點擊同分頁站內路由、頁面位於頂端且來源/目的 DOM 尺寸有效時啟用共享轉場；Ctrl/Cmd/Shift/Alt 點擊、新分頁及下載連結維持瀏覽器原行為。
- 導覽事件不延遲。路由切換前複製來源 DOM 作為暫時視覺代理，首頁代理會移除 Canvas 元素，只保留 CSS 漸層泳池與既有文字/標籤；不讀取 Canvas 像素、不建立 WebGL 資源。代理 `aria-hidden`、`inert`、`pointer-events:none`，並以 fixed transform/opacity 跨越既有兩端。
- 首頁至功能頁及 Sidebar 返回首頁：共享代理以 520ms `power2.inOut` 由實際起點移至目的端；最後 120ms 讓真實目的端淡入，代理於結尾淡出。這是 DOM/CSS 視覺代理，不是泳池真實畫面快照或 3D 模型變形。
- 六個首頁連結提供 120ms 的微小縮放選取回饋。功能頁內切換維持 Sidebar，不重播泳池縮放；現有 `usePageEntrance` 提供約 250ms 內容轉場。瀏覽器 Back/Forward、深層網址及沒有可靠起訖位置的導覽不攔截、不等待，改用目的端最多 180ms 淡入。
- 行動版（720px 以下）不進行橫向/縱向比例變形，改用目的端短淡入；`prefers-reduced-motion: reduce` 不建立共享代理或 GSAP 入場動畫。

## 取消、生命週期與相容性

- 共享代理只存活於短動畫；GSAP timeline 在完成時清理代理、opacity 與自身狀態。快速再次導覽、路由不符、resize、背景頁籤、元件卸載或其他中斷均會取消 timeline、清除代理與目的端暫時樣式。選取回饋 timeout 亦於完成或卸載時清理。
- 不設定 `will-change` 在永久元素上；代理僅使用 transform/opacity，且不接收指標事件。沒有持續 RAF、Canvas snapshot、GPU readback 或尺寸測量迴圈。
- 未修改 `PoolScene` 的初始化/dispose、`WaterApp`、`InteractionController`、Canvas 尺寸、DPR、ResizeObserver、既有 RAF/visibility/pause/resume、效能診斷或 standalone 頁面。
- 未修改 FairTicket AI 後端、模型/門檻、OTP、`antiScalpingService.ts`、Vite API proxy、購票/讓票驗證、訂單/付款/票券/退款/庫存、失物/會員資料、LocalStorage 或 local-repro-demo。未建立測試訂單或送出驗證。

## 修改檔案

- `src/stagey/animations/usePoolTransition.ts`：以單次 DOM 代理與 GSAP timeline 取代單純目的端淡入；補上 fallback、輸入偏好及完整取消/cleanup。
- `src/stagey/App.tsx`：將目前路由傳入轉場 hook，使其判斷首頁、功能頁與子頁導覽。
- `src/stagey/shell.css`：新增代理外觀、點擊選取回饋與 reduced-motion 規則。
- `docs/visual-refinement-v0.9-c.md`：記錄本階段範圍、實作、驗證與限制。

## 驗證結果與限制

- `npm.cmd run build`：TypeScript 與 Vite production build 成功；保留既有 Three.js chunk 超過 500kB 警告。
- `git diff --check`：最終 tracked 差異通過；新增紀錄另檢查無尾隨空白。
- 共享瀏覽器以鍵盤逐一啟用六個首頁連結並返回，六個 hash 路由與 Sidebar 六入口均存在。每次往返 DOM 都是單一 Canvas，且同一個 Canvas element identity 不變；沒有以此取代滑鼠視覺驗收。
- 375px 下首頁/會員中心均無水平溢出；`prefers-reduced-motion` 下首頁入口可導覽且沒有共享代理。功能頁內切換時 Sidebar DOM identity 維持不變；瀏覽器 Back/Forward 可往返 `#/account` 與 `#/lost-found`。
- 購票頁程式仍含「防黃牛驗證」與「FairTicket AI 後端」選項；對 `http://127.0.0.1:8082/` 執行唯讀 GET 回 HTTP 200。沒有呼叫驗證 POST、建立測試訂單或更動 API/後端。
- 共享瀏覽器當時為 `document.hidden=true`、375px viewport、DPR 約 0.667；六個漂浮入口座標重疊，真實 pointer 命中無法有效驗收。瀏覽器隱藏時 GSAP timeline 未能在自動化等待期間完成，因此不能將該次自動化當作桌面視覺/動畫完成或前景資源清理證明；已停止重複相同的隱藏頁測試。
- 此隱藏瀏覽器亦沒有可信的前景 RAF/效能樣本，故不回報 FPS、P95、render calls、triangles、geometries 或 textures，也不宣稱與 V0.9-B2 基線等同。程式沒有新增 render pass 或 Three.js 呼叫；仍需以前景瀏覽器有限抽樣。
- 日夜模式、reduced-motion/Back/Forward 的實際視覺表現、桌面滑鼠命中、375px 手機前景畫面、水波/hover/Space 暫停與購票驗證區的瀏覽器執行期確認，若當前瀏覽器不可見，均列為待人工驗收。

## 最精簡人工驗收

1. 在前景開啟 Vite STAGEY 首頁；桌面日/夜各逐一點擊六個漂浮入口，確認選取後縮至 Sidebar，再按「泳池首頁」返回；確認 Canvas 不重建、無殘留代理。
2. 連續切換兩個 Sidebar 入口，測一次瀏覽器 Back/Forward；切換瀏覽器 reduced motion 後重試。檢查 Sidebar 穩定且轉場結束後所有連結可操作。
3. 375px viewport 重試首頁往返；移動游標觀察水波/hover，按 Space 暫停與恢復。以 `stageyPoolPerf.enable()`/`read()` 在前景穩定取樣首頁與短暫轉場，不要在背景分頁使用數值。
4. 開啟購票子頁，確認「防黃牛驗證」區與既有 API 選項仍在；只檢查，不送驗證、不建立訂單。
