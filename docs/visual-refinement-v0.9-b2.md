# STAGEY V0.9-B2 — 泳池水面邊緣與玩偶雕塑感精修

日期：2026-12-07
分支：`feature/visual-refinement`
修改前提交：`ccaa929 style: refine pool environment and clay toy visuals`

## 範圍與基線

開始時分支符合預期，`git status` 為乾淨；沒有切換分支或建立提交。本階段只修改首頁泳池水面顯示網格、Stagey 圓角水面邊界、六個玩偶材質/幾何細節、首頁標題及開發期效能診斷。不改日夜水色、泳池 layout/相機、互動路由、物理座標、LocalStorage、功能頁或 V0.9-C 動畫。

### 邊緣成因與畫質設定

- `RoundedBoxWaterAbove.frag` 原先以硬式 `discard` 判定 rounded-box 圓角裁切。Canvas 雖已有 WebGL antialias，但 fragment discard 沒有子像素 coverage，故圓角邊界仍可能呈現鋸齒。
- 水面顯示網格原為 200×200，頂點由 256×256 模擬貼圖取樣並做高度位移。這使水波造成的可見邊緣只按 200 段取樣，與模擬格點的採樣密度不同；屬於另一項已確認的網格化來源。實際畫面中各來源的視覺占比仍無法由目前截圖工具確認。
- Stagey 的 above/below water surface display mesh 改為 240×240（每軸 +20%）；simulation texture 仍為 256×256。這只改顯示 tessellation，不改物理、raycast、碰撞或 toy projection。Caustics plane 維持 200×200。
- Stagey 圓角 shader 改以 rounded-rectangle signed distance 計算一像素等級的 `fwidth` coverage，並用既有 `WebGLRenderer({ antialias: true })` 的 alpha-to-coverage 抗鋸齒；幾何邊界與裁切形狀不變。非 Stagey shader 分支保留原本硬式裁切。

| 項目 | 修改前 | 修改後 / 實際採用值 |
|---|---:|---:|
| Water surface display geometry（Stagey） | 200×200 | 240×240 |
| Water surface display geometry（standalone） | 200×200 | 200×200，不變 |
| Water simulation ping-pong target | 256×256 | 256×256，不變 |
| Stagey simulation sampling | 有 HalfFloat 或 float-linear 支援時使用 `LinearFilter`；否則依既有 capability fallback | 不變 |
| Stagey caustics target | 768×768，LinearFilter | 768×768，不變 |
| Object reflection / refraction targets | 初始化 512×512；resize 後依 CSS 尺寸調整，最長邊上限 1024 | 不變 |
| Object shadow target | 1024×1024 | 1024×1024，不變 |
| Embedded DPR cap | `min(devicePixelRatio, 1.0)` | 不變；沒有足夠的 DPR≥1 實測依據採用 1.25 |
| Canvas antialias | 啟用 | 啟用；Stagey water material 額外使用 alpha-to-coverage |

Render targets 沒有全面升級，亦沒有每幀改變 DPR/renderer size/target size。整合瀏覽器回報 device DPR 約 0.667，所以這次量測無法代表一般 DPR 1 或高 DPR 桌面的畫素品質；沒有宣稱完成 DPR 1.25 候選評估。

### 六個玩偶

所有物件仍使用既有幾何/材質重用、位置、hover、投影標籤、hit target 及漂浮更新；不新增 post-processing 或陰影 pass。

| 玩偶 | 精修 |
|---|---|
| 粉色耳罩式耳機 | 頭帶 Torus 截面由 0.025 增至 0.028，radial/tubular segments 12×36 增至 16×48；耳墊外露厚度略增。 |
| 紫色愛心應援棒 | 愛心 extrusion depth 0.045→0.055、bevel 0.012→0.014，bevel segments 3→4、curve segments 16→20；奶油白外殼與紫色內面保留；手柄改用既有圓柱幾何。 |
| 薄荷綠復古相機 | 圓角機身厚度/深度由 0.13/0.23 增至 0.16/0.25；鏡頭環及既有柔圓快門細節保留。 |
| 蜜桃色/奶油白雙層票券 | 前後票厚度由 0.10/0.105 增至 0.12，Z 深度由 0.16 增至 0.17；兩層偏轉、票根和壓印細節保留。 |
| 橘白救生圈 | 共用 Torus tube 0.036→0.040，radial/tubular segments 12×40→16×48；分色條帶 segments 12×10→16×16。 |
| 奶油黃色小鴨 | 共用球面幾何由 28×18 增至 32×24，改善頭、身、嘴與眼睛的曲面取樣；原有比例、朝向及特徵位置保留。 |

共用 RoundedBox bevel segments 3→4。共用 clay material roughness 0.80→0.76；DirectionalLight intensity 2.2→2.5、HemisphereLight 1.8→1.45，降低均勻填光、增加主光/半影層次。night 強度仍沿用原有 `nightMix` 漸變公式，材質金屬度、代表物和品牌色均不變。Radial contact-shadow texture/opacity 不變。

### 中央品牌文字

發現原 `main .pool-hero-copy h1` 字級選擇器沒有匹配首頁實際 DOM：persistent pool 是 `.stagey-home` 的子節點，與 `main` 同層。因此舊規則未套用時，桌面/手機實際 H1 都是瀏覽器預設 32px。新規則以 `.stagey-home` 為作用範圍，並保留系統字型、700 字重及中央對齊。

| viewport | 修改前實際 H1 | 修改後 H1 | 修改前/後副標 | 垂直 gap |
|---|---:|---:|---:|---:|
| 1440px desktop | 32px | 37.76px（+18%） | 18.4px → 19.6px（+6.5%） | 0.45rem → 0.34rem（-24.4%） |
| 768px narrow | 32px | 32px（responsive 下限） | 11.52px → 12.288px（+6.7%） | 0.34rem |
| 375px mobile | 32px | 27.2px，避免等比例放大及遮住上排標籤 | 10.4px，不變 | 0.2rem |

日間深海藍與夜間月光白保留；日間寬暈影 alpha/範圍與夜間文字陰影降低。DOM bounding-box 抽樣確認三種 viewport 的 H1/副標沒有互疊，375px 的 H1/副標與六個標籤均無交疊，文件無水平溢出。

## 效能診斷修正

原 `PoolPerformanceDiagnostics` 在 `enable()` 時會清除既有 intervals，但 `lastFrameTime` 不會在 RAF 停止後重設。WaterApp 雖已停止 hidden、inactive route 與 manual pause 的 RAF，恢復後第一個 RAF interval 仍可能包含整段停留時間，顯著拉高 average/FPS 計算，與使用者第二次觀察到的低 FPS / 正常 P95 型態相符；但無法證明這就是該次數值的唯一成因。

- 路由 deactivate/visibility hide/手動暫停及停止續排程時重設 timestamp baseline；恢復後第一幀只建立新基準，不把停留時間算作前景 interval。
- 連續前景 RAF 中的正且有限長幀仍完整保留；沒有以閾值刪除慢幀。
- enable 時清空舊 intervals、timestamp 和 render/resource counters。
- `read()` 新增 `frameSampleCount`、`maximumFrameTimeMs`、`framesOver50ms` 及累積有效 interval `measuredDurationMs`。最近 300 個 intervals 的 average、FPS 與 nearest-rank P95 算法維持；不新增 RAF 或逐幀 log。

驗證時離開首頁約 0.8 秒再返回，量測 duration 累計約 1716ms（兩段前景樣本），route-hidden 停留未計入；pause/resume 保持 `rafRunning=false/true`，暫停期間未加入 interval。額外以 120ms 同步阻塞模擬一次前景卡頓，工具讀到最大間隔約 99.9ms 且 `framesOver50ms=1`，確認真實前景慢幀不會被隱藏。

## 同條件效能量測

環境：本機 Vite development server、整合瀏覽器；viewport 均是 CSS viewport、device DPR 0.6667；首頁 idle、active、visible、未暫停、無 pointer/route 操作。前測每個狀態約 2.2 秒；後測使用穩定 4.2 秒樣本（252 個 intervals）。不是 Edge 實體裝置或 GPU-time profiler，亦不能外推至 DPR 1+。

| CSS viewport / canvas | 主題 | 修改前 FPS / avg / P95 | 修改後 FPS / avg / P95 | 修改後 max / >50ms |
|---|---|---:|---:|---:|
| 1440×900 / 1440×693 | 日 | 60.019 / 16.661ms / 16.8ms | 60.021 / 16.661ms / 16.8ms | 16.9ms / 0 |
| 1440×900 / 1440×693 | 夜 | 60.022 / 16.661ms / 16.8ms | 60.019 / 16.661ms / 16.8ms | 16.8ms / 0 |
| 768×900 / 745×693 | 日 | 60.027 / 16.659ms / 16.8ms | 60.019 / 16.662ms / 16.8ms | 17.0ms / 0 |
| 768×900 / 745×693 | 夜 | 60.017 / 16.662ms / 16.8ms | 60.021 / 16.661ms / 16.8ms | 17.0ms / 0 |
| 375×900 / 375×197.36 | 日 | 60.019 / 16.661ms / 16.9ms | 60.020 / 16.661ms / 16.8ms | 16.9ms / 0 |
| 375×900 / 375×197.36 | 夜 | 60.026 / 16.660ms / 16.9ms | 60.020 / 16.661ms / 16.8ms | 17.0ms / 0 |

修改前 backing pixels：1440 desktop 960×462、768 narrow 496×462、375 mobile 250×131；修改後一致，pixel ratio/effective DPR 均 0.6667。Calls 維持 61；Geometries 14、Textures 12 均不變。Triangles 由 195,126 增至 249,962（+54,836，+28.1%），合併了水面 tessellation 與玩偶曲面精度調整；無法由 aggregate renderer.info 分拆各自增量。穩定重複樣本 FPS/P95 沒有達到 10%/20% 警戒退步；CSS 像素比低，無法代替真實高 DPR GPU 評估。

早期較短的後測窗口曾記錄到 1440px 日間 max 198.6ms、夜間 max 150ms，且 375px 日間 max 60.7ms；這些前景間隔照實保留。後續各 viewport/theme 穩定 4.2 秒重測皆沒有重現 >50ms 幀。未將短測尖峰視為已定位的 GPU regression，也未用排除慢幀來讓 FPS 數字變好。

## 瀏覽器驗收及限制

- `npm.cmd run build`、`git diff --check`：最終執行結果記錄於交付回報；Vite 原有 Three.js >500kB chunk warning 保留。
- 日/夜切換、hover、Canvas pointer ripple、Space pause/resume、reduced-motion（轉場 0s）可操作；六個玩偶入口均到正確 hash route。
- Home→六個 route→Home 均維持單一同一個 Canvas；route 中仍為一個 canvas。無新增 browser page error / console error。
- Standalone `pool.html` 開啟一個 Canvas、lil-gui、Evan Wallace / jeantimex / zooboing 作者/來源連結；Space pause checkbox true/false 正常。Stagey 專用 tessellation/AA 由 `stageyVisual` gate，standalone 維持 200×200 與原 shader clip 分支。
- Screenshot 工具僅回傳無法放大辨識的縮圖，不能做可信的像素級人工比較；因此水色視覺保留、實際階梯減少程度、六物件光影藝術簽核皆列為「程式/資料路徑已驗證，人工視覺驗收未完成」，不宣稱通過。
- 未模擬真實作業系統 tab hidden/restore，也未測試會員切換（避免寫入瀏覽器既有 demo member LocalStorage）；Reduced-motion、manual pause、route inactive lifecycle 已驗證。未在高 DPR 實體桌機、Edge 或多種 GPU 測量；未執行所有購票/會員業務流程。
- 首次接手時共享頁面有 Vite HMR WebSocket refused，因原 dev server 未運行；重啟 Vite 後頁面可載入，後續 STAGEY/standalone 瀏覽器測試沒有 page/console error。`message channel closed before a response was received` 無法定位至 STAGEY，未做擴充功能或無關程式修改。

## 實際修改檔案

- `src/app/PoolPerformanceDiagnostics.ts`
- `src/app/WaterApp.ts`
- `src/rendering/WaterSurfacePass.ts`
- `src/shaders/RoundedBoxWaterAbove.frag`
- `src/stagey/scene/FloatingToys.ts`
- `src/stagey/shell.css`
- `docs/DESIGN_SYSTEM.md`
- `docs/visual-refinement-v0.9-b2.md`

## V0.9-C 交接

V0.9-C 可另行設計首頁與 CSS mini-pool 的淡入/共享元素視覺銜接；沿用 persistent Canvas、單一 `WaterApp`/主要 RAF、目前 resize/visibility lifecycle 與 reduced-motion。不要把本階段的美術精修與轉場混在一起，也不要新增第二個 WebGL Canvas 或改變現有 pool aspect/互動座標。

## V0.9-B2 恢復與相容性驗收（2026-12-08）

### 恢復狀態與程式差異

- 驗收分支為 `feature/final-visual-polish`，HEAD 為 `fa37f7b`；未切換分支或建立提交。
- 原始 `stash@{0}`（`WIP V0.9-B2 visual refinement before anti-scalping integration`）保留。stash 所列的七個修改檔與一個未追蹤驗收紀錄，均對應目前恢復的工作樹內容；沒有 stash pop/drop。
- 逐項檢查後，V0.9-B2 的 mesh/shader、玩偶幾何/材質、品牌字級及診斷修改均仍在。沒有額外程式修正；只有本節補充本次恢復與驗收結果。
- Stagey water display mesh 為 240×240，standalone 分支仍為 200×200；模擬貼圖與既有 render target/DPR 上限未因本次驗收再提高。`STAGEY_VISUAL` 才啟用圓角 coverage 與 alpha-to-coverage。六個既有入口及功能路由映射保留。單一 Canvas、WaterApp/RAF、ResizeObserver、visibility lifecycle、pause/resume、reduced-motion 與效能診斷程式仍沿用既有實作，未在本次修改。

### 相容性與必要驗收

- `git diff --check` 通過；未追蹤檔案僅有 `docs/visual-refinement-v0.9-b2.md`。
- `npm.cmd run build` 通過（TypeScript 與 Vite production build）。保留既有 Three.js 大型 chunk 提示；`three.module` chunk 約 593.50 kB，未因此改動分包。
- V1.0 防黃牛相關目錄、服務、Booking/TicketExchange 整合、Vite `/api` proxy 與 `local-repro-demo` profile 均存在；目前差異未包含這些檔案。`local-repro-demo` Controller 仍受 `@Profile("local-repro-demo")` 隔離。8082 根路徑 GET 回應 HTTP 200；對 `/api/integration/preflight` 的 GET 在 8082 及 Vite proxy 均回 HTTP 405，符合該 endpoint 僅接受 POST。為避免建立風險評估記錄或改變後端統計，本次不送出 POST，也未建立測試訂單。8083 未監聽，因此未做 local-repro-demo 執行期驗證。
- 共享瀏覽器首頁已 reload。日/夜控制的主題狀態可切換至 `night` 再還原 `day`；六個入口 anchor 的 href 均對應既有路由，程式觸發連結及返回首頁時，Canvas DOM identity 保持不變。未提交購票表單，亦未建立訂單。
- 桌面 1440×900 與窄版 375×900 的 DOM viewport 均無水平溢出；375px 標題 computed font-size 為 27.2px。頁面最終已返回首頁。

### 瀏覽器視覺、互動及效能限制

- 共享瀏覽器頁面持續回報 `document.hidden=true`，WaterApp RAF 停止。背景狀態令六個浮動入口暫時重疊；因此以 DOM 連結事件驗證路由，不視為真實指標命中或視覺驗收。玩偶 hover、實際水波畫面、日夜像素觀感、邊緣抗鋸齒效果及品牌/玩偶互不遮擋，仍需在前景瀏覽器人工確認。
- 空白鍵 pause/resume 狀態可由效能診斷讀值確認為 `false → true → false`；但頁面隱藏時無法確認畫面凍結/恢復效果。
- 沒有有效前景 RAF 樣本，故本次不報 FPS、P95、render calls、triangles、geometries 或 textures。診斷值為零/空值不代表場景實際成本為零；canvas 的當下 backing size 亦受 hidden lifecycle 影響，不作為效能基準。無可信新截圖或本次前景視覺簽核。

### 本機人工驗收與 V0.9-C 相容性

在前景瀏覽器開啟首頁，分別檢查日/夜、桌面與 375px 版面；逐一點擊六個玩偶入口並返回首頁，移動游標觀察水波及 hover，按空白鍵暫停/恢復。最後進入熱賣演唱會購票頁，確認「防黃牛驗證」區及 FairTicket AI 後端選項存在；不要送出驗證表單。

V0.9-C 應另案進行，優先沿用 persistent Canvas、現有單一 WaterApp/RAF、ResizeObserver、visibility/pause/resume 與 reduced-motion；以 CSS/DOM 過渡連接既有首頁與 mini-pool，不新增 WebGL Canvas、render loop 或業務狀態，也不改路由、互動座標及防黃牛 API。此建議不是本次開發範圍。
