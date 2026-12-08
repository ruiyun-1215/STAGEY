# STAGEY — Test Plan v0.1
2026-12-03
## V0.0-A 基線
- [x] 使用者回報Node/npm正常、Clone完成、套件安裝成功。
- [x] 截圖確認CMD、dev啟動、tsc/vite build完成、dist生成。
- [x] 使用者回報水面、光影、3D模型、互動正常（非獨立瀏覽器測試）。
- [x] GitHub讀取確認LICENSE、package-lock、src、public、.gitignore。
- [ ] 後續檢查正式部署base與bundle大小；不以隱藏警告代替優化。
## V0.0-B
- [ ] 文件與基線保存；main不直接覆蓋。
- [ ] npm ci、npm run dev、npm run build成功；原水波/模型/光影無回歸。
- [ ] 路由及返回首頁、resize、場景卸載/重掛、無重複canvas/事件/渲染迴圈。
## V0.1–V0.2
- [ ] 日夜切換、六模型正確入口、水波、轉場、留言審核、鍵盤/低動態/靜態備援、手機版。
## V0.3–V0.8
- [ ] 搜尋分類、活動詳情、票數及庫存驗證、付款成功/失敗/逾時、不重複扣票。
- [ ] 場次及座位視角、旋轉縮放、相片上傳/審核/隱私、資料來源正確；V0.4進階實景評估。
- [ ] A/B跨帳號讓票、原價/2張/期限/活動資格、並行請求、原票失效、新票有效、失敗回復、通知。
- [ ] 失物篩選、官方/會員發布、認領權限、非公開證明、公告一個月封存。
- [ ] 會員/場館/主辦/管理者角色權限、持久化、RLS、公開頁不洩漏敏感資料。
- [ ] 防黃牛Mock與實作清楚區分，正常/額外驗證/拒絕/服務異常/網路不穩案例，伺服器強制驗證。
## V0.9–V1.0
- [ ] Chrome及可用裝置測試、RWD、效能、部署路徑、直接刷新路由、完整展示情境與測試紀錄。
每階段記錄日期、commit、環境、預期/實際、通過/失敗/未測、修復與回歸。禁止將未測項標成通過。

## V0.0-B1 專項驗收（依使用者回報通過）
- [x] npm run dev：首頁品牌、六個導覽入口、原始泳池嵌入顯示。
- [x] 原始水面、模型切換、拖曳、光影與 GUI 正常；獨立 pool.html 仍正常。
- [x] 點擊各子頁、返回首頁、瀏覽器上一頁/下一頁、刷新 hash 路由；子頁不保留 iframe，返回只建立一個。
- [x] npm run build 及 npm run preview：兩入口及模型/材質資源正常，無重大 console 錯誤。
- [x] 窄視窗/手機寬度導覽可操作。正式泳池縮放轉場、日夜及 React/GSAP 尚不在此階段驗收。

## V0.0-B2（待測）
- [ ] 確認整合分支同時含五文件、雙入口、原始泳池及React鎖定檔。
- [ ] npm ci、npm ls --depth=0、npm run build、dev及preview。
- [ ] React六入口、404、返回、歷史及刷新；首頁iframe正常、子頁卸載、反覆返回無重複。
- [ ] GSAP淡入、快速切換、減少動態效果、日夜外層切換；泳池本身日夜不在本階段。
- [ ] 原始pool.html、模型/水面/光影、鍵盤及窄視窗回歸；Console無重大錯誤。

## B2 / B3-S 驗收紀錄
- [x] B2 使用者回報功能清單通過，截圖確認 build/preview/日夜介面及正確 commit。
- [x] B3-S 使用者回報回歸通過，截圖確認 npm audit 0、PR #4 合併及 main 4c190e1。
## V0.0-B3（待驗收）
- [ ] dev/build/preview、雙入口正常；首頁直接 canvas 無 iframe、無原說明或 GUI。
- [ ] 水波、拖曳球體、鏡頭及局部鍵盤；子頁按鍵不觸發泳池。
- [ ] 窄視窗 resize、快速反覆離開/返回、載入中離開、StrictMode、無重複 canvas/GUI 或重大 console 錯誤。
- [ ] WebGL 不可用時文字導覽及重試可用；原 pool.html 所有模型與 GUI 獨立正常。
- [ ] npm audit、資源釋放檢查。完整 GPU profiling 尚待執行；正式模型、日夜泳池材質及縮放動畫不在此輪。

## V0.1-A1（待本機驗收）
- [ ] build、dev、preview；首頁長方形、白色池框、俯視、無裁切及黑色背景。
- [ ] 水波、球體拖曳及暫停正常；首頁固定鏡頭，獨立 pool.html 自由鏡頭及模型保持正常。
- [ ] 桌面與窄視窗構圖、Canvas 1/0/1、iframe 0、Console、npm audit。
- [ ] 依使用者截圖評估構圖比例與材質；白天光學精修及夜間模式不在本輪驗收。

## V0.1-A1-R（待本機驗收）
- [ ] 泳池占容器寬度較 A1 明顯增加、池框更薄、四邊完整、白色池畔磁磚取代黑背景。
- [ ] 池底細方格可見且折射一致，池畔開孔不遮水面；桌面及窄視窗不裁切。
- [ ] build/dev/preview、水波、球體拖曳、暫停、路由回歸、standalone、Console、audit。白天光學及夜晚燈光仍待後續。

## V0.1-A1-R2 (pending)
- [ ] build/dev/preview; thin rim and deck opening, no gaps; wall tint and water clarity; click/drag ripples; Shift held before mouse-down lifts sphere, release while running produces displacement; regular drag remains horizontal.
- [ ] route cycling, Canvas 1/0/1, original demo drag and shader regression, audit and clean status. Compare first return vs repeated return lag; actual GPU profiling pending.

## V0.1-A2 (pending)
- [ ] build/dev/preview; observe idle water for 15 seconds, verify subtle moving caustics rather than repeated strong drops; click/drag and Shift-lift/release still work.
- [ ] pause freezes animation; resume without accumulated burst; tiles remain visible, no blown-out highlights, geometry unchanged, original pool.html unchanged.
- [ ] route cycling, canvas 1/0/1, no iframe, console, audit, clean status; record cold/warm navigation lag separately (not a resolved performance issue).

## V0.1-A2-R (pending)
- [ ] Build/dev/preview; centered title/subtitle and whole pool visible on desktop; mobile fit and text contrast; clicking through heading makes ripples.
- [ ] Seamless interior, tiled exterior, dynamic sunlight and gentle idle waves, interactive ripples, no obvious grid artifacts or shader errors; pause/resume. Homepage test sphere intentionally removed; standalone sphere lift/controls retained.
- [ ] Compare cold/warm navigation, idle and active ripple responsiveness, canvas 1/0/1, audit, clean status. Performance improvement not measured yet.

## V0.1-A3 pending
- [ ] build/dev/preview; full-width deck, near-flush water, centered legible title, stronger blue and directional shadows; hover/click/drag, pause, mobile touch; standalone original unchanged; route cycling, audit, clean status. Verify font fallback offline. Record any remaining visual/performance issue for later refinement.

## V0.1-B1 pending
- [ ] Build/dev/preview; toggle day/night repeatedly, same canvas, geometry, water movement and interaction, legible text, no shader errors; theme retained when navigating away and back; paused theme switch redraws; standalone unchanged; audit and clean status. Compare performance with A3; tile seam remains open.

## V0.1-B2 pending
- [ ] Build/dev/preview; smooth reversible day/night including quick repeated toggles, paused mode, reduced-motion preference; same canvas identity; unchanged water interaction and geometry; navigation away/back retains selected theme; no mismatched exterior CSS grid; compare perceived performance and record FPS if available; standalone pool unchanged; audit and clean status. Upper water-edge grid and exact full-page tile alignment deferred; do not claim measured GPU improvement without data.

## V0.2-A1 pending
- [ ] Build, dev, preview; six objects visible, two concert regions and four other routes correct, keyboard links, back navigation, day/night same canvas, pause freezes bobbing, water interaction outside targets, mobile labels, standalone pool unchanged, audit and clean status. Check FPS again with same viewport. Final water contact/shadows/reflection and mini-pool animation not acceptance requirements for A1.

## V0.2-A2 pending
- [ ] Identify each toy from overhead without reading labels; inspect day/night, no overlap with title or pool edge, visible soft contact shadow, hover/focus emphasis, six routes, pause, standalone, build/preview, FPS comparison. Verify no GPU/console regressions. Physical reflections and transition deferred.

## V0.2-B1 pending
- [ ] Build/dev/preview; same canvas reference home → feature → home, no hidden simulation draw, all six mini links including regions, browser back/forward, direct deep link, theme changes while away, mobile navigation, keyboard focus, reduced motion, audit. Compare return hitch and FPS; no claim of full seamless FLIP yet.

## V0.2-B2 pending
- [ ] Build without CSS syntax warning; verify four new silhouettes day/night, tickets/duck unchanged, hover, contact shadow, all routes and sidebar symbols; verify return canvas identity, rapid navigation, reduced motion, mobile, preview, original pool.html and audit. Confirm animation does not obscure navigation or content; if problematic fall back to B1 entrance. Final art remains deferred.

## V0.3-A (pending)
- [ ] Build/dev/preview, western and asian toy links prefilter correctly (3 western concerts / 4 sessions; 4 asian concerts / 4 sessions); header all shows 8 sessions.
- [ ] Search LUMINA yields 2 sessions, venue/date/status combinations, price ascending, empty result, reset, refresh and browser history; four statuses visible across fixtures.
- [ ] Detail direct URL, selected session, invalid ID, disabled purchase, day/night contrast, narrow viewport, keyboard, homepage return and original pool.html, audit and clean status.

## V0.3-B pending
- [ ] LUMINA SES001/SES008 switch updates date, status, A/B/C price and mock stock; invalid or mismatched session falls back within same concert; direct detail refresh and invalid concert ID.
- [ ] Search/filter -> detail -> switch session -> return retains original filters; browser back/forward; header highlights concert detail; typing does not replay entrance animation.
- [ ] Seat-view link carries concert/session/venue IDs (destination remains placeholder); purchase disabled in all statuses with accurate message; no actual payment. Day/night, mobile, keyboard, pool return, build/dev/preview/audit.

## V0.3-C pending
- [ ] SES001 A/B/C selection, 1/2 tickets totals; no zone or no agreement blocked; existing count 1 + quantity 2 blocked, 2 + 1 blocked.
- [ ] allow/challenge (complete)/deny/error; edits invalidate previous quote; no order yet; no payment or personal data.
- [ ] Direct URL sold/soon/ended, mismatched session, missing session and invalid concert blocked; refresh resets selection; day/night, keyboard, pool return, build/preview/audit.

## V0.3-D pending
- [ ] Create A zone 2 tickets, total 10400; stock 12 to 10; limit blocks another order; reload order.
- [ ] Failed payment retains hold and allows retry; successful payment terminal; repeat blocked.
- [ ] Cancel or wait five minutes, stock restored and limit released; expired order cannot pay.
- [ ] Invalid order ID, day/night, preview, build and audit; reset demo history after testing.

## V0.3-E pending
- [ ] Empty tickets list; pending/failed/cancelled/expired orders issue zero tickets.
- [ ] Pay two-ticket order: exactly two distinct stable IDs; one-ticket order adds one; refresh and navigate without duplicates.
- [ ] Ticket detail matches paid order; direct invalid ID safe; clear demo orders removes associated tickets.
- [ ] Existing paid D order automatically appears; day/night, preview, build, audit and pool regression.

## V0.4-A pending
- [ ] Camera toy/header/mini navigation opens seat page; default Taipei Arena; all four venues have distinct schematic layouts; selecting venue clears previous session.
- [ ] A/B/C map and buttons stay synchronized, keyboard Enter/Space, refresh/back/forward; no session means no prices.
- [ ] LUMINA SES001/SES008 detail links and ticket links carry correct venue/session/zone; prices 5200/3800/2800 vs 5400/4000/3000, sold stock zero; paid/pending orders reduce stock and expired holds restore it.
- [ ] Invalid/mismatched URL context safe, no unrelated prices; day/night, narrow viewport, build/dev/preview/audit, pool and booking regression. 3D and photos deferred.

## V0.4-B pending
- [ ] Taipei Arena opt-in preview; overview drag/zoom and reset; first-person A/B/C and left/center/right visibly differ; no seat inventory change.
- [ ] Other venues remain 2D; switch back, close/reopen, navigate away/back, resize, day/night, WebGL failure fallback; no repeated canvas or console errors. Build/dev/preview/audit and existing pool/booking/ticket regression.

## V0.4-C pending
- [ ] DAYBREAK SES007 A/B/C upload own nonpersonal raster test image, consent required; future session blocked, invalid format/oversize rejected; pending not public, approve appears in matching gallery, reject remains hidden, delete removes, reload persists; venue/zone/session filter isolation; storage cap and storage failure handled; day/night, mobile, build/dev/preview/audit and pool/3D/booking regression.

## V1.1 最終整合（2026-12-08，有限驗收）

- [x] 程式碼檢查六個首頁入口、`toyEntries`/Sidebar 與 HashRouter 路由對應。
- [x] 程式碼檢查一般購票及官方釋票共用 FairTicket preflight／OTP adapter；後端為預設模式；錯誤不放行；LOW／MEDIUM／HIGH／身分拒絕處理及風險通過與建單／付款的區隔。
- [x] 程式碼檢查瀏覽器端訂單、會員、票券、退票、釋票與失物資料連動；不寫入或清除瀏覽器資料。
- [x] 程式碼檢查同一 persistent PoolScene 架構、原始 `pool.html`、D1 profile 隔離與 FairTicket 來源說明；未修改 Canvas／Shader／幾何／動畫。
- [x] 參照 V1.0-D/D1 與 V0.9-C 先前紀錄；本輪未將先前證據冒稱為新測。
- [x] 本輪 `npm.cmd run build`、`git diff --check` 通過；隔離 Preview 瀏覽器有限驗證 Header／Sidebar、Hash 深層路由重新整理、主題及同一 Canvas 路由間 identity；未建立交易。首頁 moving toy pointer 與精確 375px viewport 尚待人工驗收，詳 `docs/final-integration-v1.1.md`。
- [x] Preview 只在本輪的 `127.0.0.1:4174` 啟動後停止；原有 8082 未停止。stash 清單前後保持原項目，未操作。
- [ ] 公開 HTTPS、正式 API URL/CORS、靜態檔案掛載、Dashboard／Simulator/API 存取控制及公開部署均未驗收；列為 V1.2 上線前置，不屬本輪通過項。

不重跑 V1.0-C/D/D1 全矩陣、不建立完整活動或會員矩陣、不清除 LocalStorage、不進行 GPU/FPS/DPR 測試。任何風險檢查通過都不等於付款成功；課堂 prototype、合成樣本及模擬交易限制請依 README 與 final integration record 說明。
