# STAGEY — Changelog
## 2026-12-03 · V0.0-A
- Fork原始threejs-water並clone到Windows本機；保留MIT License。
- 原始npm找不到：重啟VS Code後PATH正常；PowerShell限制npm.ps1，改用CMD，未要求降低安全設定。
- 使用者回報npm ci/dev/build及水面、模型、互動光影通過；截圖證實Vite 6.4.3、366ms啟動、123 modules、1.55s build、dist及node_modules存在。
- 已知警告：minified JS 935.12 kB，gzip 227.16 kB，超過500 kB提示，非建置失敗；留待分割及效能優化。
- GitHub基線 main f35a700a16fe386beac997806ed4471018c93ef7。
## V0.0-B · 文件初始化
- 新增五份開發文件；不修改原始程式或套件。防黃牛自建與實景3D重建採條件式評估；保留所有核心需求。
- 待辦：閱讀實際WaterApp/Renderer生命週期、加入React/路由/GSAP、封裝泳池、建置與瀏覽器回歸測試。
- 正式建置base目前沿用原始/threejs-water/，部署時修正。尚未驗證公開部署。

## V0.0-B1 · 隔離泳池與網站骨架（待本機驗收）
- PR #1 已合併；使用者截圖確認五份文件同步。
- 原始 index.html 完整保存在 pool.html，原始 src/main.ts、WaterApp、Shader、模型、LICENSE、套件及鎖定檔不變。
- 新增暫時的 TypeScript 外層、hash 導覽及六個入口；首頁以 iframe 隔離舊泳池，離開首頁移除 iframe，避免跨頁持續執行舊渲染迴圈。此為過渡整合，並非最終 React 或迷你泳池設計。
- Vite 雙入口，base 改為相對路徑；待驗證開發與正式 preview 的素材載入。
- React、GSAP、正式元件及視覺仍待下一子階段；不宣稱已完成。

## 2026-12-04 · V0.0-B1 驗收及 V0.0-B2
- B1 依使用者回報22項通過；截圖證實126 modules、1.70s build、雙HTML入口及preview泳池；PR #2 已合併 main ed8a695。
- React依賴安裝截圖成功，但 feature/react-foundation 從舊基線 f35a700 分出，缺B1及docs。遠端套件commit ea8af64 保留；以最新main另建整合分支，原樣沿用其 package.json、package-lock.json，不重寫歷史。
- React/HashRouter/GSAP外層、共用頁面、日夜介面狀態、減少動態效果與動畫清理；泳池仍為隔離iframe，原始渲染程式不改。正式日夜泳池與直接Three.js封裝待B3/V0.1。
- 新版尚未實際建置及瀏覽器驗收；npm install-scripts警告待檢視，不盲目批准。

## 2026-12-04 · V0.0-B2 驗收、B3-S 安全修正及 B3 直接掛載
- B2 使用者回報全部功能驗收通過，172 modules、2.53s build；PR #3 合併。B3-S 更新 nanoid 3.3.20、postcss 8.5.34、source-map-js 1.3.0、Vite 6.4.6；PR #4 合併 main 4c190e1，使用者截圖確認 npm audit 0。esbuild 指令碼及 bundle 大小警告仍保留。
- B3 新增 PoolScene，動態載入 WaterApp、直接掛載容器、ResizeObserver、局部鍵盤、清理 RAF/事件/GUI/render targets/materials/geometry/context，並提供載入失敗重試及文字導覽。保留 pool.html 與原作者說明、shader、物理演算法及鎖定檔。首頁暫不載入非同步 Duck，獨立 Demo 保留；正式模型及日夜光源待後續階段。
- 本次尚未執行 TypeScript/build 或實際 WebGL 測試，不宣稱已驗收；非同步資源及反覆掛載需回歸測試。

## 2026-12-06 · B3 驗收與 V0.1-A1
- B3 本機 build 173 modules、4.07s；無痕 Console 回傳 ['',1,0]、['#/exchange',0,0]、['#/',1,0]，原紅色錯誤未重現；PR #5 已合併 49a054a。完整 GPU profiling 尚待後續。
- A1 使用原有 Rounded Box 尺寸介面統一渲染及物理邊界，新增白色池框與原創程序磁磚、固定俯視鏡頭及容器 fit。獨立 Demo 保留自由鏡頭及原始材質。水色、陽光、夜間燈光、玩偶仍待後續；未執行本機建置或 WebGL 驗收。

## V0.1-A1-R · 2026-12-06
- A1 fcdd226 本機 build 175 modules / 3.98s，使用者回報互動及回歸測試正常。實際截圖顯示黑背景、池體偏小、池框偏厚、池底磁磚過大，視覺不予結案。
- A1-R 調整比例 4:1.9、池框 .065、pitch -89°、響應式容器及鏡頭留白；程序磁磚每張 8×8；新增有真實開孔的池畔磁磚 mesh。最終畫面重設 clear color，避免焦散 pass 黑色清除值污染背景。保留原 shader、模擬與 standalone 行為（本輪未修改原始 Demo 專屬設定）。待本機 build / WebGL 驗收。

## V0.1-A1-R2 · 2026-12-06
- R1 build 175 modules / 6.69s confirmed. User reports lift regression, unnatural ripples, sharp color bands, preference for nearly invisible rim and slight preview navigation lag.
- R2 introduces Shift-drag vertical movement for fixed overhead view, throttled/softer pointer drops, nearly flush rim, STAGEY-specific wall shading and Fresnel adjustments, DPR cap 1.5 and duplicate resize guard. Build/WebGL and performance measurement pending. No claim of eliminating lag; standalone shader branch preserved.

## V0.1-A2 · 2026-12-06
- R2 1cdf388 local build 175 modules / 3.99s, Vite ready 540ms. User accepts geometry, rim, water color and lift/ripple improvements; reports mild initial Preview navigation lag improving on repeated navigation. Performance remains open, cause not established.
- A2 adds low-amplitude periodic heightfield disturbances, daylight sun direction, bounded caustic gain and simulated-normal sun highlights. Reduces R2 flat brightness and slightly adjusts tint. No geometry, package or route changes. STAGEY only; local build and WebGL validation pending.

## V0.1-A2-R · 2026-12-06
- A2 148fac6 local build 175 modules / 5.05s, dev ready 436ms, audit 0. User reports lift regression, flat/grid-like water and stronger lag; requests centered hero and surface-only clickable toys.
- R removes temporary sphere from homepage (standalone retained), centers HTML hero, uses seamless interior with tiled exterior, replaces periodic drops with directional micro-wave optical normals shared by caustic/surface shaders. Adds interpolated simulation texture where supported, bounded fixed-step updates, DPR cap 1.25, smaller caustic target, avoids repeated empty-target clears, hides underside in fixed overhead view. Local build/WebGL and performance measurement pending.

## V0.1-A3
- A2-R accepted by user: smoother interaction, reduced grid artifacts, improved water. A3 adds full-bleed home, optional web fonts with fallback, near-flush rim, deeper blue and stronger directional shading, bounded hover ripples. Local build and visual tests pending. Night and toy development next; no measured FPS improvement claimed.

## V0.1-B1
- A3 8281271 accepted as daylight baseline; local build 4.22s, 175 modules, dev ready 444ms. User reports tile seams and renewed navigation/animation lag; both remain open.
- B1 connects React theme to existing WaterApp, adds night water color and analytic perimeter glow, dark deck/rim and warm CSS ambient accents. Same canvas, geometry and simulation; no added packages. Local build/WebGL and performance tests pending.

## V0.1-B2
- B1 7cb5d0e accepted: user reports night visual acceptable; build 4.27s, 175 modules; same canvas checks true/true. Water upper-edge grid artifacts remain open alongside performance and tile continuity.
- Add 550ms reversible theme interpolation on existing render loop, including paused redraw and reduced-motion preference. Limit embedded pixel ratio to 1.0 and skip night-only fragment calculations in fully day mode. Replace mismatched CSS tile grid outside 3D canvas with solid deck-colored surround; exact continuous tiling remains future polish. No dependency changes. Local validation pending.

## V0.2-A1
- B2 accepted and merged in PR #6 (bd04c36). Reported rAF samples 18.9 / 60.2, modes not independently identified; performance remains open.
- Six procedural 3D float prototypes, shared scene and projected accessible links, region query for concert placeholders. No new packages. Physical reflection/contact shadows and final clay geometry deferred to A2; mini-pool transition to B. Local build and runtime acceptance pending.

## V0.2-A2
- A1 local build success (176 modules, 2.52s); six routes and floating appearance reported working. Overhead recognition rejected for refinement.
- Rebuilt silhouettes/details for six models, softened rounded geometry, contact-shadow approximation, hover/focus feedback. No dependency changes. Build/runtime pending.

## V0.2-B1
- A2 build verified by user (177 modules, 2.65s); navigation works, return hitch and four toy recognition issues reported.
- Persist home scene across routes, suspend hidden simulation/render, add mini-pool navigation and GSAP entrance/return. Final art deferred; local runtime pending.

## V0.2-B2
- B1 user verified persistent canvas [1,true,true] away and [1,true,false] home, and smoother navigation. CSS minifier whitespace warning reported.
- Replace four approved models, preserve motion and shadows; align sidebar symbols; normalize CSS selector; add destination geometry transition. Local build/visual verification pending.

## V0.3-A · 2026-12-06
- V0.2-B2 local build 2.44s, 177 modules; user accepted models and canvas identity; PR #7 merged at 2900b50. Transition polish remains open.
- Add fictional concert/venue/session fixtures, pure listing service, region/query/venue/month/status filters, sorting, responsive cards and preliminary ID detail route. One card per session. No new dependencies or actual sales. Local build/runtime pending.

## V0.3-B · 2026-12-06
- A local build confirmed 181 modules, 2.80s, dev 369ms; user reports functional tests passed, screenshots confirm day/night, 8 sessions, LUMINA 2, selected detail. Bundle warning remains.
- Add fictional descriptions, session selection, per-session ticket zone IDs/prices/stock, venue notes, schematic zone layout, seat-view context link, purchase rules and status messages. Purchase disabled until C. Preserve list filters on return; avoid entrance animation on query changes. Local build/runtime pending.

## V0.3-C · 2026-12-06
- B accepted by user local tests, screenshots show 499a1be, build 2.75s, dev 372ms, matching prices/stock and seat-view URL.
- Add mock booking form, session/zone/quantity validation, standard ticket quote, simulated existing count and allow/challenge/deny/error verification. No orders, payment, real reservation or security enforcement. Local C acceptance pending.

## V0.3-D
- C accepted by user report; screenshots confirm build, quote, agreement and limit rejection.
- Browser-local orders, five-minute holds, success/failure/cancel/expiry, order history and reset. D local acceptance pending.

## V0.3-E
- D accepted by user report; screenshots confirm pending, paid, cancelled, expired and successful build.
- Derive stable individual demo tickets from paid orders, add ticket list/detail and order links; use fixture inventory source directly. E local acceptance pending.

## V0.4-A
- V0.3-E user reports acceptance; build screenshot confirms b05b23c, 188 modules / 2.71s. PR #8 merged at 2b6cac8.
- Add four distinct schematic venue outlines, keyboard-accessible A/B/C zone map, validated venue/session context, existing fixture prices and local order-derived availability, links from concert details and demo tickets. Taipei Arena default. No actual seat coordinates, 3D, photos or booking changes. Local acceptance pending.

## V0.4-B
- A accepted by user; screenshots confirm 6298f50, 191 modules / 3.29s, dev 337ms, day/night map and LUMINA A price 5200 / remaining 10. Focus outline and existing chunk warning retained for polish.
- Opt-in lazy-loaded Taipei Arena schematic Three.js model, instanced seats, overview orbit/zoom, A/B/C and left/center/right simulated eye positions, reset, demand rendering and cleanup. Other venues remain 2D. No precise real seating or photography. Local build/WebGL acceptance pending.

## V0.4-C
- B hotfix b4e3daa accepted by user; build 193 modules / 2.70s; overview, first-person and canvas [1,1,true] screenshots. Console async message source unverified.
- Add browser-local photo gallery by venue/zone/session, ended-session submission, raster re-encoding, consent, five-record storage cap, simulated approve/reject/delete. No actual official photos, upload server, verified ownership or role authorization. Local acceptance pending.

## 2026-12-08 · V1.1 最終整合與 Release Candidate 準備
- 確認分支 `feature/final-visual-polish`、HEAD `47c12bba6db2f32f4d9243b8a37804f17b37af83`、工作區初始乾淨；僅讀取 V0.9-B2 stash 清單，未操作 stash。
- 檢查六入口／HashRouter、購票與釋票 FairTicket 呼叫及錯誤封閉、瀏覽器端訂單／會員／退票／票券／失物資料關係，以及 V1.0-D/D1 與 V0.9-C 既有驗收紀錄；不宣稱本輪重跑完整矩陣。
- README 換為 STAGEY 專案說明；新增 V1.1 整合紀錄與部署指南；Master Plan、API Contract、Test Plan 更新實際狀態，不刪除舊開發紀錄。
- Footer、FairTicket Dashboard 與 Simulator 增列課堂原型、模擬資料與合成樣本限制。未改模型、風險規則、OTP、交易資料結構／LocalStorage keys、Canvas、Shader、幾何或動畫。
- V1.2 公開部署尚須存取控制、HTTPS、正式 API 設定及靜態檔案衝突驗證；本階段未部署。

## 2026-12-08 · V1.2 最終部署封裝與期末展示準備
- 新增 Node/npm、Maven/Java 21 多階段 Dockerfile、`.dockerignore` 及免費、關閉自動部署的 `render.yaml`；不修改套件版本或納入生成的 `dist/`、`target/`、JAR。
- Vite 僅在 `render-demo` build mode 使用 `/stagey/`；本機一般 base 與 `/api` dev proxy 保留。正式空 API base 使用同源 `/api/...`。
- 新增 `render-demo` profile：使用 Render `PORT`、`0.0.0.0`、無敏感 `/health`、根路徑導向 STAGEY。伺服器 Basic Auth 保護所有其餘路徑，API 有每服務實例 120 次／分鐘上限；D1 Controller 不載入，不啟用 CORS config。MEDIUM 無公開 OTP delivery，維持拒絕放行。
- 更新 README、部署指南、Master Plan；新增 V1.2 最終部署紀錄及期末展示指南。未更動模型、OTP 邏輯、交易業務、LocalStorage keys、視覺、池面、Canvas 或 GSAP。
- 驗收及 Docker/Render 狀態以 `docs/final-deployment-v1.2.md` 的實際結果為準；未 commit、push、建立 Render 服務或部署。
