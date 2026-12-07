# STAGEY — Design System v0.1
2026-12-03 · 視覺基準草案，參考圖與模型待確認
品牌：STAGEY. / Hi, I'm STAGEY. / Your next stage starts here.
風格：互動長方形泳池、俯視鏡頭、磁磚、即時波紋、光影反射折射與焦散、霧面圓潤3D黏土。保留原始水面模擬，參考使用者提供影片及 https://jeantimex.github.io/threejs-water/ 。

## 場景
白天：米白背景、白池框、清澈藍水、陽光；暫定 #F7F7F2 #FFFFFF #6DCBF0 #168AC1。
夜晚：深灰背景、黑池框、深藍水、柔和藍紫光；暫定 #14161B #292D35 #123D67 #43A7C7。共用場景及模型，切換材質光源，保留文字對比。
六物件：粉色耳機/購票、淡紫相機/座位、奶油黃雙票券及交換箭頭/讓票、橘白救生圈/失物、白雲/粉絲留言、耳機應援棒游泳圈吉祥物/指南。造型待確認；初期程式幾何，精細模型可用GLB。
首頁：左上Logo返回、頂部文字導航、右上通知會員、日夜開關、中央品牌及購票捷徑、漂浮物、下方近期演唱會及頁尾客服/規範/隱私。
子頁：桌面左側直立迷你泳池；座位視角上方迷你導覽；手機底部文字導覽；購票付款只用精簡Logo導覽。社群中欄貼文與右欄規則；失物卡片和篩選；座位左分區/中視角/右資訊/下方圖庫。
互動：hover標籤與微放大、點擊水波、泳池縮小/展開、內容淡入，目標400–600ms主要轉場，細節可重疊。留言經審核成雲影，禁止交易與個資；吉祥物開指南/FAQ/客服。
可用性：可見文字導航與鍵盤操作、焦點、減少動態效果、限制玩偶漂移、不需追逐點擊；低效能或WebGL失敗用靜態泳池備援。頁面切換暫停或釋放3D，場館與泳池不同時重度渲染。正式視覺以後續參考圖與瀏覽器測試確認。

## 2026-12-06 泳池參考圖確認
- 白天：長方形白色磁磚及完整池框、近垂直俯視、透明水藍、陽光波光、物件移動清晰波紋。夜晚：同幾何與鏡頭，深青藍水色、青藍水下光、暖色池畔燈，戶外飯店式低奢氛圍。六個黏土物件需有部分浸水、漂浮、陰影及水波，不以平面圖片代替。
- A1 暫定水平長方形（桌面構圖）、全寬 4 / 全長 2.3、深度 0.65（世界單位）、俯視 pitch -82°，依本機截圖調整。A2 白天光學、B1 夜晚場景、B2 共用主題與轉場、V0.2 玩偶。

### A1-R 構圖修訂
依使用者實際畫面意見：泳池應主導首頁，白色池框需薄，池外為白色方形磁磚地面，不是黑色獨立模型展示。暫定 4:1.9 水面、0.065 池框、近垂直 -89° 鏡頭，容器比例 1.95:1；以後續實際截圖微調，日夜共用幾何。池底與池畔磁磚均採程序材質。

### R2 visual feedback
Nearly invisible coping (0.012 world units), matching deck color; preserve white tiled deck. Soften wall/water color transitions, avoid dark bands. Normal drag moves horizontally; Shift-drag provides explicit elevation with fixed top camera. Later toys need independent floating behavior and touch/keyboard accessible controls.

### A2 daylight refinement
R2 geometry accepted by user. Preserve near-invisible coping, white deck, overhead camera and interaction. Daylight should exhibit subtle continuous motion even without input, visible refracted tile detail, natural light focusing and soft sunlight glints; avoid uniform neon cyan and clipped highlights. A2 parameters provisional, actual rendering acceptance pending.

### A2-R revised product direction
Homepage title and subtitle centered over pool; text does not intercept pointer input. Seamless interior (no grout), exterior white tiled deck retained. Directional micro-wave optics plus interactive heightfield ripples. Six original clay toys are surface-floating navigation targets with gentle bob/tilt/drift, partial immersion, shadow and click/keyboard navigation; no arbitrary lifting/sinking required. Standalone retains physics controls. Typography provisional; exact original video not verified in this revision.

### A3 day finish
Reference video reviewed: deep blue daytime pool, dark centered typography, tiled surroundings, floating navigation. STAGEY uses original branding, optional Funnel Display and Zen Maru Gothic, near-flush water at y=0 with rim y=0.018, full-bleed homepage, bounded mouse-hover ripples. Night palette remains next milestone. No exact reproduction of reference required.

### B1 night scene
Use same overhead camera, near-flush water, seamless interior and interaction as day. Dark blue water, cyan perimeter glow, charcoal deck and restrained warm corner ambient accents. Initial glow is shader-based, not physical underwater fixtures. Keep heading legible. Theme changes do not remount canvas. A3 tile seam and performance remain open for refinement.

### B2 integration
Day/night geometry and approved palette remain unchanged. Theme transition 550ms, reversible without remounting, reduced-motion preference honored. Canvas deck remains tiled; outside canvas use solid matching surround to avoid conflicting grid scales (continuous tile alignment deferred). Embedded pixel ratio cap 1.0 is a performance tradeoff; standalone unaffected. Water edge grid artifacts deferred to later optical polish.

### V0.2-A1 prototype
Following latest six-entry navigation proposal: western microphone, Asian lightstick, binoculars, tickets, chest, duck/member. These are provisional geometry; earlier headphones, camera, rescue ring, fan cloud and guide mascot concepts remain recorded and must be reconciled before final art, not silently removed. Keep center title, two rows, shared canvas, bounded bob/tilt, keyboard links. Existing GSAP entrance retained. V0.2-B target: clicked object feedback, pool shrinks into desktop vertical mini navigation, content expands/fades in, reduced-motion fallback; no simultaneous heavy venue/pool rendering. Original video not re-inspected this round.

### V0.2-A2 overhead model revision
A1 build and navigation accepted by user; screenshot revealed unreadable overhead silhouettes. Re-sculpt all six prototypes in XZ plane with visible top-facing features, rounded geometry, individual yaw and no generic oval base (duck uses a ring). Add inexpensive procedural contact-shadow approximation and hover emphasis. Keep shared camera, routes and center title. True water refraction/reflection for multiple objects remains pending; contact shadows are surface overlays, not physically projected floor shadows. Final appearance requires local acceptance. GSAP mini-pool transition still V0.2-B.

### V0.2-B1
A2 technical acceptance; final artwork not accepted. Proposed redesign: pink headphones, lavender heart lightstick, mint camera, orange-white lifebuoy; retain tickets and duck. Defer artwork, aliasing and tactile polish to V0.9 or dedicated asset pass. B1 keeps homepage canvas mounted, hides/suspends it on feature routes, uses lightweight CSS mini-pool navigation and GSAP entrance/return. Not a continuous same-object FLIP transition; refine in B2 if needed. No second WebGL context. Keep original full scene camera and routes.

### V0.2-B2
User approved four replacements: pink over-ear headphones, lavender heart lightstick, mint retro camera, orange/white lifebuoy. Keep existing toy group rotation, drift, hover, contact shadows, tickets and duck. Sidebar symbols match concepts. GSAP destination transform approximates shared-element geometry; not continuous physical WebGL shrink. Fine artwork, water contact and edge aliasing remain V0.9.

### V0.3-A
Keep persistent pool and mini navigation. Concert listing uses responsive poster cards, original typographic gradient demo artwork, shared day/night theme, labelled controls and keyboard links. V0.9 retains immersive transitions, title hierarchy, clay/water detail and performance polish.

### V0.3-B
Detail hero, selectable session buttons, responsive price/venue panels, labelled schematic stage/zone layout (not real seating), status-specific disabled purchase control. Preserve prior list query on return. No final artwork changes.

### V0.3-C
Use shared concert panels and day/night styles for selectable ticket zones, quantity, agreement, explicitly labelled mock verification and quote. Final visual refinement deferred.

### V0.3-D
Reuse concert panels for order summary, countdown, explicit simulated payment actions, history and reset. No pool/animation visual changes.

### V0.3-E
Reuse concert panels for ticket list and details. Explicit demo labels and text identifiers; no imitation QR. Preserve pool and navigation visuals.

## V0.9-A 全站 UI 基礎（2026-12-07）

V0.9-A 延續本文件既有泳池及黏土入口方向，集中精煉共用介面；不改動泳池模型、shader、Canvas 生命週期、路由、會員來源或交易流程。

### 品牌與字體

- STAGEY.、Hi, I'm STAGEY. 及 Your next stage starts here. 保持原文案。
- 功能介面採 premium playful、modern editorial 與 soft-clay 細節；保留泳池藍及六個入口的色彩識別，內容層級以清晰資訊為先。
- 採本機系統字體 fallback（Aptos、Segoe UI、Microsoft JhengHei、Noto Sans TC）；不要求載入外部 CDN 字體。中英文沿用一致字重與行距，不以額外字距塑造繁體中文字形。

### Semantic tokens

Light / night 均由 `.stagey-app[data-theme]` 提供相同語意 token 名稱，元件應引用語意而非自行定義一套 theme：

| Token | Light | Night |
|---|---|---|
| Page / surface / raised surface | `#F7F8F4` / `#FFFFFF` / `#FFFFFF` | `#101C29` / `#1C3042` / `#243B4E` |
| Primary / secondary / muted text | `#173B50` / `#456373` / `#637987` | `#E6F0F3` / `#B3C5CE` / `#9BB0BC` |
| Border | `#D2DEE1` | `#3C596B` |
| Action / hover / action text | `#2F718A` / `#245A70` / `#FFFFFF` | `#B8E3EE` / `#D2F0F5` / `#173B50` |
| Focus / success / warning / error | `#438DAA` / `#176845` / `#85551A` / `#A33B48` | `#B8E3EE` / `#92DDB4` / `#F1CC83` / `#F4A4AB` |

Tokens 亦涵蓋 disabled 色、radius、spacing、content max-width、card shadow、UI transition duration 及六類功能識別色。功能狀態仍須提供文字，不得只依顏色傳達。

### 文字、版面及互動

- 內容 max-width 1320px；共用 main、子頁 sidebar gap、card surface 與表單尺寸使用一致節奏；一般內文維持 16px/1.6，頁標題依 viewport 適度縮放。
- 標籤與欄位保持關聯；checkbox/radio 為固定觸控尺寸，不套用文字欄位的 100% 寬度。按鈕不預設滿版；disabled、pressed、focus-visible 均有獨立狀態。
- 訂單、票券、公告及認領識別碼允許安全換行；搜尋欄保留原本中文 composition 流程。
- UI hover/focus/click transition 約 160ms；保留既有泳池主題轉場，並尊重 `prefers-reduced-motion`。

### Header、迷你泳池及主題

- Header 仍提供原有 STAGEY.、所有路由導覽、全站共享 DEMO-A/B 選擇器及日夜按鈕；窄螢幕導覽換行，會員選擇器與主題按鈕不互相覆蓋。
- 子頁保留 CSS 迷你泳池與原六個入口。桌面使用 sidebar，窄版改成較寬的文字/玩偶入口網格；active、hover、focus 均可辨識。
- 使用既有 React theme state，不新增 LocalStorage theme key。日夜只切換共用語意 token；不 remount WaterApp。

### 功能色方向

歐美演唱會 #EFA9BC、日韓演唱會 #B8AAE4、座位視角 #AFDCCB、官方讓票 #F2BC9C、失物招領 #EFA66E、會員中心 #F4DC83。色彩用於柔和 clay 入口及服務識別，重要文案採符合可讀性的深色，不直接以粉彩字色承載關鍵資訊。

## V0.9-B 泳池美術與入口互動（2026-12-07）

V0.9-B 在不改泳池尺寸、相機、Canvas/WaterApp 生命週期、路由與六入口識別的前提下，細化首頁環境和玩偶表面：

- 日間 deck 使用暖白磁磚 `#F6F2E9`、磁磚縫 `#E4DED2`，池內與圓角池沿使用柔和暖白 `#F1EDE4` / `#F7F4EC`；水面及池底吸收色降低藍色飽和，保留原即時波紋、反射及 caustics。
- 夜間 pool deck/外側背景採 Midnight 深藍灰 `#172B3C`，池沿 `#294457`，外側柔光改為低彩度月光藍；水面繼續使用同一 Shader、波面及 caustics，只調整現有夜間顏色與周邊光暈。
- 既有玩偶幾何/材質重用；耳機耳罩加厚並拓寬頭帶，應援棒手柄更圓厚，相機快門改為柔圓凸點，救生圈截面微增厚，小鴨頭身及喙部調整。票券維持奶油白與蜜桃色雙層、圓角、票根/壓印細節。
- 接觸陰影降低不透明度，漂浮幅度仍小且自然；Hover 在現有 WaterApp RAF 中平順縮放回饋。Reduced-motion 及手動暫停時 hover 立即到位；CSS active 狀態提供不阻塞導覽的短暫點擊回饋。
- 首頁品牌字改用深海色/低成本柔和文字陰影，夜間使用 Moonlight `#DDF4FA`；功能標籤保留既有連結投影定位與觸控 hit target。入口提示改為「點擊漂浮玩偶，探索你的下一場演唱會。」；波紋與空白鍵操作保留為次要提示。原始泳池測試/作者資訊連結仍保留。
- Sidebar 沿用六個既有 emoji、`toyEntries` 顏色與 CSS-only mini-pool，不建立額外 Canvas；完整圖示資產留待 V0.9-C。

## V0.9-B2 水面邊緣與玩偶雕塑光影

- 保留 V0.9-B 日夜水色、pool layout、相機、即時水波及既有六入口；僅 Stagey water surface display mesh 從 200×200 加密至 240×240。原始 `pool.html` 保留 200×200。
- Stagey rounded-water shader 以 signed-distance coverage、`fwidth` 和既有 WebGL MSAA alpha-to-coverage 平滑圓角裁切；不模糊水面、不更改物理邊界或模擬貼圖。
- 六個程式幾何玩偶延續共用霧面黏土材質，roughness 由 0.80 調為 0.76；主光提升、半球填充光降低，保留日夜配色及既有接觸陰影。
- 首頁標題依實際 persistent-pool DOM 位置套用 responsive 規則：桌面 1440px 標題 37.76px（相對原實際 32px 約 +18%），副標 19.6px（約 +6.5%），間距縮短約 24%；375px 標題維持較小的 27.2px 以免遮擋玩偶標籤。
- 詳細原因、render-target/DPR 設定、效能量測、驗收限制與 V0.9-C 交接見 [visual-refinement-v0.9-b2.md](./visual-refinement-v0.9-b2.md)。

沿用 V0.9-A 的品牌 tokens、字體、頁面元件與互動規範；本段僅增補首頁泳池及玩偶專用視覺規則。
