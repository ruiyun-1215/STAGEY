# STAGEY V0.9-B — 泳池環境與 3D 黏土玩偶精緻化

日期：2026-12-07
分支：`feature/visual-refinement`
基線提交：`98c6a9b`

## 原始泳池美術與架構

- Stagey 首頁由持續掛載的 `PoolScene` 以 dynamic import 建立單一 `WaterApp`；首頁之外透過既有 active/visibility lifecycle 停止 RAF，返回後重用 Canvas。
- `WaterApp` 的 `Renderer` 維持 caustics、pool、water surface、object reflection/refraction 多 pass；水波為 256×256 ping-pong heightfield。首頁 `STAGEY_VISUAL` 分支額外提供 shader 微波與既有日夜過渡，不與獨立 `pool.html` 共用新的色彩覆寫。
- 原日間外部磁磚偏冷灰藍（`#E6EEF0`），縫與 deck 灰度較重；池沿及背景近灰白。水面吸收色偏藍且反射高光較強。夜間 CSS deck 為灰色、池沿及背景不一致，shader 周邊青藍偏亮。
- 六個程式幾何玩偶已採 overhead-facing 造型、共用幾何/材質、DOM anchor 投影；原本 hover 尺度立即跳變，接觸陰影略重。功能路由、標籤 hit target 與玩偶場景座標分離。
- 首頁底部仍顯示 V0.2-B2 開發字樣；外部 CSS 迷你泳池沿用六個入口與 emoji。

## 美術與互動修改

### 日間 / 夜間環境

- `poolVisualPresets.ts`：外部 deck 改為 `#F6F2E9`，縫為 `#E4DED2`；池內基色 `#F1EDE4`、池沿 `#F7F4EC`、clear 背景 `#F6F3EB`。保留所有 poolLayout 尺寸、圓角、深度及相機設定。
- `PoolArchitecture.ts`：既有薄池沿由 Basic 改為高 roughness、零 metalness 的 Standard 材質，沿用場景既有方向/半球光，不新增燈光或幾何。
- `WaterApp.ts`：夜間 deck/背景採 `#172B3C`、池沿 `#294457`；既有 `nightMix` 和 550ms/Reduced-motion 流程不變。
- `RoundedBoxWaterAbove.frag`：僅調整 `STAGEY_VISUAL` 日間吸收色、現有高光強度與夜間低彩度深海色/邊緣光。`RoundedBox.frag` 僅調整 Stagey 專用 submerged pool tint。即時 water simulation、Fresnel、caustics pass、反射/折射路徑與 standalone Shader 分支不變。
- `shell.css`：首頁底色呼應暖白 deck；夜間使用深海藍灰背景與克制的月光藍 CSS 暈光；調整主副標題層級/柔和文字陰影。Mini-pool 改為對應日夜水色，仍為 CSS/emoji 導覽。

### 六個玩偶

- 歐美演唱會耳機：拓寬弧形頭帶、加厚粉色耳罩與耳墊；沿用原 Torus/Sphere/RoundedBox。
- 日韓演唱會應援棒：保留愛心形及奶油白邊框，微增圓角手柄厚度；不新增高面數幾何。
- 座位視角相機：圓角機身與分層鏡頭保留；快門由方形細節改為柔圓凸點，沿用共享 Sphere。
- 官方讓票票券：微增奶油白底票與蜜桃前票厚度，拉開兩層偏轉角度；保留票根壓印及 perforation，不改入口辨識。
- 失物招領救生圈：共用 Torus 截面微增厚、保留橘白分段。
- 會員中心小鴨：微調圓潤頭身及喙比例，保留眼睛、翅膀和奶油黃外圈。
- 所有 geometry/material 仍於 `FloatingToys` 建立一次並重用；接觸陰影降低 opacity，玩偶保留原功能色與夜間照明。

### 微互動與首頁

- 玩偶浮動/傾斜僅輕微增加；hover scale 改在既有更新迴圈中插值，離開 hover 平順復原。Reduced-motion 及手動暫停下採即時狀態；無新增 RAF、tween、pointer delay 或每幀資源配置。
- 標籤原投影定位、連結與 hit target 保持不變；hover/focus 陰影改善，active 有短暫 CSS 回饋。
- 中央品牌文案原文不變，日間採 `#173B50` 深色及輕柔亮度保護，夜間採 `#DDF4FA`；窄版字級保留可讀性。
- V0.2-B2 提示改為「點擊漂浮玩偶，探索你的下一場演唱會。」；波紋與空白鍵說明保留為次要提示。原始 pool 測試與作者資訊連結未刪除。

## 修改前後效能數據

測量工具：開發瀏覽器頁面的 `stageyPoolPerf`，啟用診斷後穩定約 5 秒讀取。測試環境為同一整合瀏覽器與首頁日間；視窗 375×1200 CSS px、DPR 約 0.667、Canvas 375×197.36 CSS px / 250×131 pixel。數據是 RAF interval 與 renderer.info，不是 GPU 時間。

| 狀態 | FPS | 平均 frame interval | P95 | Calls | Triangles | Geometries | Textures |
|---|---:|---:|---:|---:|---:|---:|---:|
| 修改前日間 | 60.02 | 16.661 ms | 16.8 ms | 61 | 194,762 | 14 | 12 |
| 修改前夜間 | 59.62 | 16.772 ms | 17.0 ms | 61 | 194,762 | 14 | 12 |
| 修改前波紋互動後 | 60.02 | 16.661 ms | 16.8 ms | 61 | 194,762 | 14 | 12 |
| 修改後日間 | 60.02 | 16.661 ms | 16.8 ms | 61 | 195,126 | 14 | 12 |
| 修改後夜間 | 60.02 | 16.661 ms | 16.8 ms | 61 | 195,126 | 14 | 12 |
| 修改後波紋互動後 | 60.02 | 16.661 ms | 16.8 ms | 61 | 195,126 | 14 | 12 |

修改前後皆為同一整合瀏覽器、375×1200 CSS px、DPR 約 0.667；Canvas CSS/pixel 尺寸相同。FPS/平均/P95 未見退步，calls/geometries/textures 不變；triangles 增加 364（約 0.19%），來自共用 Sphere 的相機快門細節，低於效能警戒門檻。修改前後日夜及波紋操作均為單一 Canvas、`active=true`、`hidden=false`、`paused=false`、RAF running。數據是單次開發瀏覽器樣本，不代表其他 GPU/裝置。

視窗抽樣（整合瀏覽器模擬讀值）：1440×900、1025×900（1024 模擬值因 viewport 換算為 1025）、768×900、375×1200；文件寬度未超過 viewport/client width。Canvas CSS/backing pixels 分別約 1440×693/960×462、1002×693/668×462、745×693/496×462、375×197/250×131；有效 DPR 約 0.667。六個投影連結的 hit-area 在抽樣視窗皆落於泳池場景內。

## 修改檔案

- `src/stagey/config/poolVisualPresets.ts`
- `src/stagey/scene/PoolArchitecture.ts`
- `src/stagey/scene/FloatingToys.ts`
- `src/stagey/components/PoolScene.tsx`
- `src/stagey/shell.css`
- `src/app/WaterApp.ts`
- `src/shaders/RoundedBoxWaterAbove.frag`
- `src/shaders/RoundedBox.frag`
- `docs/DESIGN_SYSTEM.md`
- `docs/visual-refinement-v0.9-b.md`

## Build 與瀏覽器驗證

- `npm.cmd run build`：TypeScript/Vite production build 成功（209 modules）；既有 Three.js shared chunk >500 kB 警告保留，未調高 warning limit。
- `git diff --check`：通過。最終 `git status` / `git diff --stat` 於交付前再確認。
- 瀏覽器：日間/夜間/波紋效能診斷前後比較完成；切換 theme、DEMO-A→B→A 後 canvas identity 不變；六入口逐一往返皆到正確 hash route、同一 canvas 保持掛載。
- 空白鍵暫停讀值為 `paused=true` / `rafRunning=false`，恢復後 `paused=false` / `rafRunning=true`。Reduced-motion 模擬下標籤 transition 為 `0s`。
- 原始 `pool.html`：單一 canvas、lil-gui、Evan Wallace / jeantimex / tile source 作者及來源連結均存在；空白鍵可切換 GUI paused checkbox true/false。
- Resize 抽樣與 canvas aspect/backing pixel 比例如上；page document 無水平溢出。抽樣過程未觀察到應用 JavaScript page error。
- 截圖工具在此整合瀏覽器回傳空白頁面影像，無法產生可用日間/夜間桌面/窄版比較圖；空白輸出已刪除，未列為視覺簽核通過。

## 已知限制與 V0.9-C 交接

- 本階段不製作完整客製 sidebar 圖示；保留 emoji/CSS mini-pool，避免第二個 WebGL Canvas。
- CSS 外框柔光是靜態漸層；不新增 Bloom、post-processing、動態陰影或燈光。
- 玩偶是既有程式幾何精修，非外部 GLTF；實際藝術簽核仍需本機大尺寸螢幕目視確認。
- 未能由整合瀏覽器模擬真實作業系統背景分頁恢復；觸控實體裝置、不同 GPU、所有 route 業務流程及手動視覺截圖比對未驗證。點擊水面操作有執行並取得診斷讀值，但截圖限制下未完成人工像素視覺確認。
- V0.9-C 可在另外階段設計泳池到側欄 mini-pool 的 shared-element/反向轉場；先保持 V0.8-B1 persistent Canvas、尺寸比例、hidden lifecycle 與 reduced-motion，勿在本階段加做或 remount WebGL scene。
