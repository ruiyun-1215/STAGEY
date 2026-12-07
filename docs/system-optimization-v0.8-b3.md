# STAGEY V0.8-B3 — WebGL 渲染效能與畫面穩定性

## 範圍與原始架構分析

本階段只處理渲染診斷、resize 冪等性與動畫生命週期，不改動場景外觀、核心水波 shader、路由、業務規則或資料。

- `WaterApp` 建立單一 Three.js `WebGLRenderer`。嵌入 Stagey 的 pixel ratio 為 `min(devicePixelRatio, 1)`；獨立 `pool.html` 保留原生 `devicePixelRatio`。
- `ResizeObserver` 監測嵌入容器；window resize 也呼叫同一 resize handler。嵌入容器 inactive、頁籤隱藏或尺寸為零時不 resize；CSS 寬高改變才更新相機、renderer 與 render targets。
- 主迴圈由單一 nullable RAF handle 管理。V0.8-B1 已使嵌入泳池在非首頁／背景頁籤停止迴圈，恢復前同步時間與尺寸；standalone 不使用嵌入式 active/visibility gate。
- 每個動畫更新包括水波 ping-pong render target（固定 256×256）、normal pass、玩偶更新；draw 階段包括物件光學 target（初始 512×512、上限 1024 邊長）、caustics pass（Stagey 768×768；standalone 1024×1024）、pool、水面與最終場景。物件不存在時，反射／折射／陰影 target 會清空而非重繪物件。
- 玩偶 geometry、material、shadow texture 在 `FloatingToys` 建構時共享／建立一次；每幀更新既有玩偶位置與 hover 樣式。玩偶螢幕投影只更新既有 DOM link 的位置。沒有每幀 React state 更新。
- `WaterApp.update` 對 Stagey 水波時間步長限制為最多 50ms，水波使用最多 50ms simulation debt；恢復時亦重設時間基準。空白鍵暫停由 `SimulationControls` 保持。

### 本階段確認的問題

1. 手動暫停時，舊 RAF callback 仍每幀重新排程；雖不持續執行完整 WebGL draw，仍有不必要的 JavaScript/RAF 工作。
2. `ObjectTexturePass.setSize` 每次收到尺寸都呼叫三個 render target 的 `setSize`，沒有自行拒絕無效尺寸或相同實際 target 尺寸。
3. 沒有在既有 RAF 上可選啟用的可量測資料，無法直接檢查有效 DPR、frame interval、完整多 pass draw call 數及生命週期狀態。

沒有發現需要調整 DPR 上限、render target 品質或 shader 演算法的證據；故維持既有畫質與所有水波、caustics、玩偶及光學 pass。

## 實際修改

- `src/app/WaterApp.ts`
  - 開發模式提供 `window.stageyPoolPerf` 診斷 API；不建立面板、額外 RAF 或逐幀 console 輸出。
  - 將完整動畫幀的 `renderer.info` 統計包住原有更新與 draw，包含水波 simulation 和各 render pass。
  - 手動暫停時完成最後一次 draw 後停止 RAF；恢復時重設時間與 simulation debt。暫停中的日夜過渡仍使用既有 RAF，過渡完成後停止。
  - 返回／尺寸不變時，暫停狀態仍執行一次 draw；切換路由或 visibility 不會解除手動暫停。
  - 路由隱藏、背景頁籤及暫停／恢復時清除舊 simulation debt，避免累積後跳動。
- `src/app/PoolPerformanceDiagnostics.ts`
  - 開發期可選診斷；保留最近最多 300 個 RAF interval，提供 FPS、平均及 P95 frame time、draw calls、triangles、geometry/texture 計數、Canvas CSS/像素尺寸、有效 DPR、active/hidden/paused/RAF 狀態。
  - 啟用時暫時停用 `renderer.info` 自動 reset，並在既有動畫幀起訖重設與讀取；停用時恢復自動 reset。
- `src/rendering/ObjectTexturePass.ts`
  - 只接受有限且大於零的 resize 尺寸；target 實際寬高沒有變化時不重設三個反射／折射 targets。
- `docs/system-optimization-v0.8-b3.md`
  - 本階段分析、實測、限制及驗收方式。

## DPR 與渲染尺寸策略

- Stagey 嵌入池維持 `min(devicePixelRatio, 1)` 的保守上限；standalone 沿用原本未封頂策略。沒有為了提高 FPS 降低嵌入池畫質或改動獨立頁面。
- 相機 aspect、renderer CSS 尺寸及 target resize 都依有效非零容器寬高更新；Canvas 內部像素尺寸由同一 renderer pixel ratio 決定。
- 既有 host 尺寸快取繼續阻擋重複 resize；無效尺寸不會更新相機或 render targets。Object target 另加實際 target 尺寸相同時的早退。
- 物件 reflection/refraction targets 仍限制最長邊 1024 像素；固定解析度的 wave simulation 與 caustics target 不因 viewport resize 重建。

## 效能診斷 Console 指令

只在 Vite development mode 提供；首頁泳池載入後，在瀏覽器 DevTools Console 執行：

```js
stageyPoolPerf.enable()
```

穩定運行約 5 秒後讀取：

```js
stageyPoolPerf.read()
```

停用並恢復 Three.js 原始自動統計行為：

```js
stageyPoolPerf.disable()
```

FPS、平均及 P95 使用最近最多 300 個已量測 RAF interval；停用或手動暫停時不再產生新 interval，因此讀值是最近運行窗口，不代表當下即時 FPS。`read()` 不寫入 console、不排程計時器，也不新增動畫迴圈。

`renderer.info` 是 draw call/triangle 與資源數量，不是 GPU 時間。診斷期間在動畫幀開始 reset，幀結束讀取，因而統計該幀 `Water` 更新與 WaterApp 所有 Three.js render calls；直接互動 draw 則統計該次 draw。它不提供每個 pass 的分項耗時、GPU execution time 或 compositor 成本。Three.js 資源計數也不是 GPU bytes。

## 效能測量

### 本機瀏覽器實測（修改後）

- 日期：2026-12-07；Vite development server；整合瀏覽器；首頁首次穩定後量測約 4 秒。
- FPS：60.02；平均 frame interval：16.661 ms；P95：16.8 ms。
- 單一最新完整量測幀：61 render calls、194,762 triangles、14 geometries、12 textures。
- Canvas CSS 尺寸及實際像素尺寸：816×260；有效 pixel ratio：1；active=true、hidden=false、paused=false、RAF running=true。
- 快速切到功能頁時 active=false、RAF running=false；此時 Canvas CSS box 為 0×0（頁面將其隱藏），保留既有 816×260 backing size。返回後 active=true，尺寸按有效 DPR 同步，Canvas DOM identity 相同。
- 瀏覽器 viewport resize 模擬中，窄視窗有效 DPR 約 0.667 時，Canvas CSS 約 563×296、backing pixels 約 375×197，符合 CSS 尺寸乘有效 DPR 的比例；未出現重建 Canvas 或頁面錯誤。
- 空白鍵暫停後讀到 paused=true、RAF running=false；切出再返回首頁仍保持 paused=true。再按空白鍵後 paused=false、RAF running=true。
- paused=true 時切換日夜，過渡期間 RAF 暫時運作，約 550ms 完成後停下；按空白鍵恢復後正常運作。
- 日夜切換後 Canvas identity 相同。測試首頁與功能 hash routes、原始 `pool.html`；沒有捕捉到 page error。

修改前未在相同瀏覽器／視窗／DPR 保存 FPS 或 `renderer.info` 基線，因此不提供修改前後 FPS 比較或提升百分比。以上為本機單次環境數據，不代表其他 GPU、裝置或 production 效能。

## 已完成驗證

- `npm.cmd run build`：TypeScript 與 Vite build 成功；保留原本 Three.js chunk 超過 500 kB 警告，未調整 warning limit。
- Browser：
  - Stagey 首頁渲染及診斷 API。
  - `/concerts`（含 western/asian query）、`/seat-view`、`/exchange`、`/lost-found`、`/account`、`/tickets`、`/orders`、booking hash route 順序快速切換；隱藏路由時 RAF 停止。
  - 首頁 → 功能頁 → 首頁 Canvas identity 相同。
  - 空白鍵暫停、跨路由保持暫停、恢復後 RAF 狀態。
  - 日夜切換、viewport resize 與 Canvas 尺寸。
  - standalone `pool.html`：單一 Canvas、lil-gui；空白鍵能將 GUI 的 Paused 勾選狀態切換為 true/false。
  - 以上自動瀏覽器步驟未發現 page error。
- `git diff --check` 與最終 git 狀態另於本階段完成時記錄。

## 尚未驗證與已知限制

- 尚未比較修改前後的同條件 FPS；開發伺服器的實測不代表 production benchmark。
- 自動化瀏覽器未能真實切換作業系統背景分頁並量測瀏覽器節流；需依下方手動清單驗收 visibilitychange。
- 未在實體高 DPR、多 GPU／低效能行動裝置及 WebGL context loss 情境測試。
- `renderer.info` 不等於 GPU profiler；統計總和無法指出最昂貴的個別 shader 或 pass。
- 本次瀏覽器路由測試只驗入口與生命週期，不代表重新測過購票、付款、讓票、退款、認領或會員資料業務。
- 獨立 pool 測過基本啟動、Canvas、GUI 與空白鍵操作，未重測所有模型、拖曳、物理與 shader 組合。

## 本機手動驗收

1. 執行 `npm.cmd run dev`，打開首頁；等待泳池穩定後在 Console 執行 `stageyPoolPerf.enable()`，等待 5 秒，再執行 `stageyPoolPerf.read()`。確認數值有回傳且 Console 沒有逐幀輸出。
2. 檢查 Canvas CSS 寬高、pixel 寬高與 DPR（backing pixel 尺寸應約等於 CSS 尺寸 × 有效 DPR）；在桌面／窄視窗 resize，多次重複後確認比例正確、無縮小、空白或舊尺寸。
3. 導航至每個 header／玩偶入口，再快速返回首頁；確認同一 Canvas、不重複 RAF、離開時 `active=false` 和 `rafRunning=false`。
4. 首頁按空白鍵暫停，離開並返回；確認 `paused=true`、沒有 RAF，按空白鍵恢復後水波／玩偶繼續。背景分頁後再返回，確認沒有水波或玩偶位置大幅跳動。
5. 在暫停時切換日夜模式及 resize，確認只更新必要畫面且不解除 pause；驗證 reduced-motion 設定。
6. 重複啟用／讀取／停用診斷，確認停用後不再收集 interval，並執行 `stageyPoolPerf.disable()`。
7. 開啟 `pool.html`，確認原有自由鏡頭、互動、模型、lil-gui、空白鍵暫停／恢復仍正常。
8. 查閱 DevTools Console、Performance 與 WebGL 錯誤；勿將開發版數據當作生產環境基準。

## V0.9 視覺／動畫相容性注意事項

- 保留 persistent Canvas 與單一 `WaterApp`；不要將 pool component 以 route key 重掛，也不要在 CSS 對 Canvas 做非等比例縮放。
- 若實作 shared-element 或縮放轉場，優先使用不改變 WebGL surface aspect 的 overlay／容器效果，並處理 reduced motion、隱藏頁面的 RAF 暫停與恢復尺寸同步。
- 新動畫不可讓手動 pause、visibility pause 與路由 active 狀態互相覆蓋；所有 resume 必須重設時間基準，並保留六個玩偶導覽及水波互動。
- 任何畫質、DPR 或 render-target 變更需在相同 viewport/DPR、同一瀏覽器與執行模式下重新量測；不可用 bundle 大小代替 FPS/GPU 指標，也不可因診斷數據直接移除現有視覺特色。
