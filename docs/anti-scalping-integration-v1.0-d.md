# STAGEY V1.0-D FairTicket AI 最終整合驗收紀錄

日期：2026-12-08
分支：`feature/anti-scalping-integration`
驗收基準：V1.0-C 整合提交 `67e8e10`

## 1. 本階段目的與範圍

V1.0-D 針對 FairTicket AI 與 STAGEY 的付款前風險檢查、錯誤封閉、一般購票及官方釋票操作、原 Dashboard／Simulator、開發與 preview API 連線進行最終驗收。範圍不包含全站後端、訂單或庫存架構重寫。

開始時確認位於 `feature/anti-scalping-integration`，工作區乾淨；`67e8e10` 是 V1.0-C 整合提交。V0.9-B2 stash 保持原樣，未執行任何 stash 操作。原始 `../FairTicket-AI-main` 專案只讀，沒有修改。

## 2. 實際問題與處理結論

先前的 `HTTP 500`／非 JSON 訊息已在本機重現並定位：

- 驗收開始時 `127.0.0.1:5174` 與 `127.0.0.1:8082` 均沒有監聽程序，原始服務未受影響。
- 5174 的 Vite `/api` proxy 轉送至未啟動的 8082 時，回傳 HTTP 500、`text/plain`，沒有有效 JSON。
- 瀏覽器如實顯示 `FairTicket API HTTP 500：回應不是有效 JSON。`，沒有建立訂單。這次 500 是整合後端未啟動造成的代理錯誤，不是已觀察到的 Java 業務例外。
- 啟動整合後端後，`GET http://127.0.0.1:8082/api/stats` 回 HTTP 200；5174 dev proxy 與 4173 preview 的 API 請求均可正常連線。

沒有證據支持需要隱藏錯誤、替換回應或修改前端／後端邏輯；本階段沒有改動產品程式碼。未刻意製造 Java 端 HTTP 500，因此不能據此宣稱後端例外路徑已全面驗收。

## 3. 修改及新增檔案

- 新增：`docs/anti-scalping-integration-v1.0-d.md`（本文件）。
- 未修改前端、Java 模型、風險規則、Dashboard、Simulator、LocalStorage keys 或原始 `pool.html`。
- Build 產物位於忽略追蹤的 `dist/` 與 `backend/fairticket-ai-integration/target/`，不是交付的原始碼變更。

## 4. FairTicket AI 模型與原始功能保留

整合版仍使用 Isolation Forest V3：固定 seed 42 的 5,000 筆訓練資料、200 棵樹、sample size 256、三項輸入特徵；未重新訓練、替換模型或調整權重。`RiskService` 保持 MEDIUM `0.580`、HIGH `0.630` 門檻與原有固定 HIGH 規則（最近請求數達 10，或多次請求間隔小於 300 ms）。

以 SHA-256 比對 sibling 原始專案，`AIDetectorV3.java`、`Behavior.java`、`BehaviorDataGenerator.java`、`BehaviorService.java`、`IdentityService.java`、`IsolationForest.java`、`RiskService.java`、`TicketController.java`、`SimulationController.java` 均相同。整合版 `VerificationService.java` 只增加 STAGEY challenge ID 與完整購票 fingerprint 綁定；原 OTP 的 60 秒有效期、最多三次嘗試及成功後一次性失效規則仍在。原始 sibling 檔案未被本階段寫入。

整合版 `index.html`、`simulator.html` 與原始副本 SHA-256 相同。原始 Dashboard 與 Simulator 保留；Dashboard 的 STAGEY `RISK_CHECK`／OTP 統計獨立於原始購票及 Simulator 計數。

## 5. API、LOW／MEDIUM／HIGH 與 OTP

| 測項 | 實際結果 |
|---|---|
| 正常 API／服務啟動 | 8082 `/api/stats` HTTP 200，回傳模型名稱 `Isolation Forest V3`。 |
| LOW | Amy/TEST002 的真實 `/api/integration/preflight` 回 `success:true, decision:LOW, requireVerification:false`；preview 畫面顯示後端檢查通過。風險檢查本身不增加 FairTicket `purchaseSuccess`。 |
| MEDIUM | 使用 Test User/TEST001 以約 900 ms 間隔送出正常 preflight；第 5 次真實模型決策為 MEDIUM，score `0.61405`、requestCount `5`、最近 interval `936 ms`、average `1072.25 ms`，並建立 challenge。非固定輸出，不能保證任意操作都會重現。 |
| MEDIUM UI／錯碼 | 瀏覽器實際顯示 OTP 欄位。提交 `000000` 後回「驗證失敗或驗證碼已失效」，沒有形成 quote 或訂單。 |
| HIGH | Bot Test/BOT001 的快速 preflight 從第 1 次 LOW 到第 10 次 HIGH；決策依原固定頻率規則產生，沒有建立訂單。 |
| 示範身分拒絕 | 未知身分實際回 HTTP 200、`success:false, decision:IDENTITY_REJECTED`。 |
| HTTP／JSON 錯誤 | 缺欄位 HTTP 400 JSON `INVALID`；無效 JSON HTTP 400；未知 API 路徑 HTTP 404。瀏覽器以受控回應測試 400、404、500 非 JSON、成功狀態但非 JSON、不完整 JSON，均顯示錯誤並沒有建立訂單。 |
| 逾時 | 以受控延遲讓 request 超過 10 秒；約 11.2 秒畫面顯示「FairTicket 後端連線逾時，未放行購票」，沒有建立訂單。 |
| 後端離線 | 真實 Vite proxy 離線請求得到 HTTP 500 非 JSON；UI 沒有放行。 |
| 重複點擊 | 受控延遲期間確認按鈕為 disabled；重複 submit 事件只觀察到 1 次 preflight request。 |
| 選票／會員／頁面切換 | preflight 等待期間切換票區或離開至座位視角，回到購票頁後沒有套用遲到的 LOW，也沒有 quote／訂單。實際 MEDIUM OTP 等待時切換 DEMO-A/B，舊 OTP 欄位消失且沒有訂單。 |
| OTP 正確、成功重放、過期 | 未取得後端 Terminal 的 OTP，故正確碼與成功後重放尚未驗收。另以真實 MEDIUM challenge 等待 62 秒，再以不可能命中的 `000000` 驗證兩次，均回 `OTP_REJECTED`；確認過期 challenge 不放行，但不等同成功後重放測試。 |

`decision` 是風險決策，不等於付款成功。實際風險檢查統計與原購票統計分離；驗收時 `purchaseSuccess` 維持 0，即使 STAGEY LocalStorage 已有模擬付款成功訂單。

## 6. 一般購票及官方釋票整合

瀏覽器測試使用 `http://127.0.0.1:4173` 獨立 origin，不清除其他 origin 的資料，也沒有清除測試資料。

| 流程 | 結果 |
|---|---|
| 一般購票 LOW、訂單及付款成功 | DEMO-A／STG003／SES003／A 區 1 張：實際後端 LOW → 顯示 quote（尚未建單）→ 建立待付款訂單 → 明確按「模擬付款成功」→ 發出 1 張本機模擬票券。 |
| 一般購票付款失敗 | DEMO-B／同活動／B 區：後端檢查後建立訂單；付款失敗保留待付款狀態、嘗試次數增加，可重試。 |
| 取消及庫存 | 取消上述 DEMO-B 訂單後狀態為已取消；B 區模擬可售數恢復原值。 |
| DEMO-A／DEMO-B 隔離 | DEMO-A 的票券未出現在 DEMO-B；切換會員後頁面持有數分開。DEMO-B 取消訂單後持有數回到 0。 |
| 退票與釋票池 | DEMO-A 的已付款票券成功模擬退票；原票顯示失效，原價加入釋票池。 |
| 官方釋票後端檢查與付款 | DEMO-B 對釋票送出真實 `OFFICIAL_RELEASE` preflight；一次得到 MEDIUM 並顯示 OTP，另一次得到 LOW 後選擇模擬付款失敗，頁面顯示「模擬付款失敗，釋票仍可購買」。釋票仍可購，釋票購買紀錄仍空白；訂單頁只顯示先前已取消的一般購票訂單。再次嘗試時後端判定 MEDIUM，未輸入 OTP 前沒有釋票購買紀錄。未取得正確 OTP，因此 OTP 後的釋票付款成功／失敗與新票發行尚未驗收。 |
| 每活動跨場次限購 2 張 | 本輪未完成兩個 session 的完整訂單矩陣；不得將文件／程式檢查當作實測通過。 |
| LocalStorage 舊格式 | 未清除、未改 keys；沒有對每一版舊 payload 執行完整相容矩陣。 |

`127.0.0.1:4173` 測試 origin 留有 DEMO-A 模擬付款成功後退票的資料，以及 DEMO-B 已取消訂單；保留未清除，與 `localhost:5173` 的使用者資料不同源。正式付款、庫存與訂單仍非伺服器權威交易。

## 7. Dashboard 與 Simulator

- 原 Dashboard 可由 `http://127.0.0.1:8082/dashboard.html` 開啟；讀到 V3 模型與風險統計。`riskChecks / riskAllowed / riskVerification / riskBlocked / riskIdentityRejected / riskOtpAttempts` 對應風險檢查事件，和原始 `purchaseSuccess`、Simulator 統計分開。
- 原 Simulator 可由 `http://127.0.0.1:8082/simulator.html` 開啟；本輪操作一次產生 20 筆合成異常行為樣本，結果為 allowed 2、verification 1、blocked 17。模擬分類只寫入 `SIMULATION` 與 simulation counters，沒有向外部售票網站送出請求。
- Simulator 分類比例是這批合成樣本的輸出，不是模型的真實世界準確率；原 Dashboard 既有研究數字是來源內容，本輪沒有重新驗證其實驗方法或修改它。

## 8. 本機啟動指令與網址

需求：Java 21、Maven、Node/npm。原始服務若已使用 8080，不需停止；整合版只使用 8082。

**CMD 視窗 1 — 整合 Java 後端：**

```cmd
cd /d "C:\Users\ruiyu\OneDrive\文件\GitHub\STAGEY\backend\fairticket-ai-integration"
mvn spring-boot:run
```

**CMD 視窗 2 — Vite dev（固定 5174、代理至 8082）：**

```cmd
cd /d "C:\Users\ruiyu\OneDrive\文件\GitHub\STAGEY"
set FAIRTICKET_API_TARGET=http://127.0.0.1:8082
npm.cmd run dev -- --host 127.0.0.1 --port 5174 --strictPort
```

**可直接複製的驗收網址：**

- STAGEY 首頁：<http://127.0.0.1:5174/>
- 一般購票：<http://127.0.0.1:5174/#/concerts/STG003/booking?session=SES003>
- 官方讓票：<http://127.0.0.1:5174/#/exchange>
- FairTicket Dashboard：<http://127.0.0.1:8082/dashboard.html>
- FairTicket Simulator：<http://127.0.0.1:8082/simulator.html>
- API 統計：<http://127.0.0.1:8082/api/stats>
- 原始獨立泳池頁：<http://127.0.0.1:5174/pool.html>

## 9. 約 90 秒展示流程

展示前先啟動 8082 與 5174，選 DEMO-A、STG003／SES003。使用尚未被相同示範身分行為紀錄影響的隔離 browser profile；風險分級取決於實際行為序列，不保證固定 LOW 或 MEDIUM。

1. **正常購票（約 20 秒）**：選 A 區 1 張、同意模擬條款、按「確認選票並驗證」。只有畫面收到實際 LOW 才繼續；展示風險檢查成功不等於付款。
2. **訂單／模擬交易（約 15 秒）**：建立訂單後再明確按「模擬付款成功」，展示本機訂單與電子票券；不是實際金流。
3. **MEDIUM／OTP（約 25 秒）**：若自然操作產生 MEDIUM，展示 OTP 欄位、錯誤碼拒絕，再由展示者讀取本機後端 Terminal 的正確碼驗證。若未產生 MEDIUM，不調整模型、不偽造結果；改展示已驗證的本機測試流程：以 Test User/TEST001 約 900 ms 間隔送出多次 preflight，本輪第 5 次得到 score 0.61405 的 MEDIUM。需要事先在隔離服務狀態重跑並確認 challenge 尚未過期。
4. **Simulator（約 15 秒）**：按原 Simulator 的開始按鈕，說明本輪 20 筆是本機合成樣本，不是真實購票資料或準確率。
5. **Dashboard（約 15 秒）**：切至 Dashboard，指出 RISK_CHECK、原始購票和 Simulator 三組計數分開，風險放行不計成 FairTicket 購票成功。

若展示流程時間不足或模型分級不同，依實際畫面說明，不要承諾未驗證條件必定輸出指定風險。

## 10. Production preview、部署及人工補測

Vite proxy 只作用於 dev server；preview／靜態部署不會自動代理 `/api`。本輪先以本機 API base 建置並在 preview 實際驗證 CORS：

```cmd
cd /d "C:\Users\ruiyu\OneDrive\文件\GitHub\STAGEY"
set VITE_FAIRTICKET_API_BASE_URL=http://127.0.0.1:8082
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

本機 preview 網址：<http://127.0.0.1:4173/#/concerts/STG003/booking?session=SES003>。遠端 production 不可使用 `127.0.0.1`；需配置瀏覽器可達的 HTTPS API base URL、精確 CORS allow-list，或在實際 web server／edge 建立同源反向代理。未部署外部服務，未使用或提交正式憑證。

人工補測順序：從後端 Terminal 取得 MEDIUM OTP → 輸入正確碼並確認頁面只顯示風險驗證完成、尚未建單 → 重放相同 challenge 必須失敗 → 等待超過 60 秒再驗證必須失敗；接著對 DEMO-B 釋票流程補測 OTP 成功後付款失敗／成功、釋票訂單及新票歸屬。最後用不同場次驗證活動跨場次限購兩張。不要清除 browser LocalStorage。

## 11. Build、未測項目與商用限制

- `npm.cmd run build`：成功；保留原有 Three.js 大 chunk 警告，沒有調高警告門檻或改渲染架構。
- `mvn -f backend/fairticket-ai-integration/pom.xml clean package`：`BUILD SUCCESS`；目前沒有 Java test sources，Maven 顯示 `No tests to run`。
- 實際瀏覽器：dev proxy 離線 fail-closed、production preview API/CORS、LOW 一般購票、MEDIUM challenge UI、錯碼、HIGH/錯誤回應 UI、逾時、重複 submit、切換會員／選票／功能頁、模擬付款成功／失敗／取消、退票及 Dashboard／Simulator 已測。
- 尚未完成：STAGEY 一般購票／釋票頁面完成 OTP 後續訂單的端到端驗收；OTP 後官方釋票購買付款；跨 session 限購端到端測試；Java 真實例外 500；完整舊 LocalStorage payload 矩陣；外部部署與正式 CORS。已測一次 LOW 後的釋票模擬付款失敗，付款失敗不建立釋票購買紀錄且釋票仍可購。隔離 OTP fixture 的正確碼、錯誤碼、過期及重放結果記於第 13 節。
- 此課堂 DEMO 的固定身分、Terminal OTP、記憶體統計與本機 LocalStorage 訂單不構成真實登入、實名驗證、抗機器人保證或伺服器端交易安全。真實風險判定不代表庫存鎖定、訂單原子性、付款或退款已具完整後端保護。

## 12. V0.9-B2 後續相容性建議

本階段只在開始及結束確認 stash 清單，未 apply、pop、drop、clear 或修改 V0.9-B2 stash，也沒有進入 V0.9-B2／V0.9-C。後續依人工驗收結果另開階段處理視覺工作；防黃牛 API adapter、購票頁與讓票頁保持獨立，避免把泳池、WaterApp、Shader、RAF lifecycle、六項功能架構或 LocalStorage 交易格式納入該視覺工作。

## 13. V1.0-D1 可重現展示 fixture（本機限定）

既有 Simulator 使用固定 seed 2033 的 20 筆異常樣本，但會寫入共用 MonitoringService 的 Simulator counters/logs，且沒有 OTP 驗證互動。一般 preflight 則由即時 request history 產生行為特徵，並非固定樣本。D1 因此新增最小的隔離 fixture：

- `LocalReproDemoController` 僅在明確啟用 `local-repro-demo` Spring profile 時註冊；固定樣本仍呼叫原 `AIDetectorV3.detect` 與 `RiskService.evaluate`，沒有指定或覆寫 score／decision。
- `VerificationService.localFixtureCode` 為 package-private 測試讀取器；只有 profile 限定的本機頁面會使用，方便從實際 `generateChallenge` 取得隨機 OTP，再送入原 `verifyChallenge`。該測試頁會顯示測試碼，不能用於真實 OTP 或公開部署。
- `application-local-repro-demo.properties` 將 fixture 綁定 `127.0.0.1:8083`。預設啟動的 8082 不註冊此頁或 API。
- Fixture 使用自己的 `VerificationService`，固定 sample 每次由同一 seed 重新生成；不注入或呼叫 `BehaviorService`、`IdentityService`、`MonitoringService`、購票、庫存、付款及 LocalStorage。

### 固定樣本的實際模型結果

| 情境 | 固定資料 | 原模型分數 | 原 RiskService 結果 |
|---|---|---:|---|
| LOW | `generateNormal()` seed 0；requestCount 1 | 0.4716405531 | LOW，規則未觸發 |
| MEDIUM | `generateAbnormal()` seed 20；requestCount 5、last interval 1445 ms | 0.6090403566 | MEDIUM，規則未觸發 |
| HIGH | `generateAbnormal()` seed 0；requestCount 12、last interval 2523 ms | 0.6139146840 | HIGH，因既有 requestCount ≥ 10 規則觸發；分數本身未達 0.630 HIGH 門檻 |

三筆資料均在實際 fixture 網頁呼叫後端重新計算；HIGH 結果明確來自原有固定 HIGH 規則，不宣稱模型分數達 HIGH threshold。

### OTP 與隔離驗收

- MEDIUM seed 20 的原模型 score 為 0.6090403566，fixture 呼叫既有 `generateChallenge` 建立 60 秒 challenge。
- 錯誤碼回 `OTP_REJECTED`；本次隨機正確碼回 `VERIFIED`；同一 challenge／正確碼重放回 `OTP_REJECTED`。
- 另開新 challenge，等待超過 60 秒後提交該 challenge 的正確碼，回 `OTP_REJECTED`。
- 以上操作皆經瀏覽器頁面與 fixture endpoints；沒有寫入 8083 或 8082 的 MonitoringService 統計。驗收時 8082 原 riskChecks 維持 2、purchaseRequests/purchaseSuccess/simulationTotal/OTP counters 維持 0；8083 fixture 統計也維持全 0。
- `mvn -f backend/fairticket-ai-integration/pom.xml package`：BUILD SUCCESS；Maven 目前沒有 test sources。Build 前確認沒有 Java process 使用整合 JAR；既有 8082 程序使用 `target/classes`，未停止該服務。未執行 clean，以免干擾該程序。

### 本機啟動與展示步驟

先確認 8083 可用並完成 package，於 CMD 啟動獨立 fixture：

```cmd
cd /d "C:\Users\ruiyu\OneDrive\文件\GitHub\STAGEY\backend\fairticket-ai-integration"
set SPRING_PROFILES_ACTIVE=local-repro-demo
java -jar target\fairticket-ai-1.0.0.jar
```

直接開啟：<http://127.0.0.1:8083/local-repro-demo>

1. 按「執行 LOW／MEDIUM／HIGH 樣本」，展示三筆原模型分數、固定 seed、規則觸發與實際分類。
2. 按「建立 MEDIUM OTP」，確認 seed 20 的模型結果及新 challenge。
3. 按「填入錯誤碼」再「驗證 OTP」，顯示拒絕；按「填入本機測試碼」再驗證，顯示成功。
4. 按「重放相同 challenge／OTP」，顯示一次性使用後拒絕。
5. 再建立新 challenge，等待頁面倒數結束後填入本機測試碼並驗證，顯示過期拒絕。

fixture 所在頁面與測試碼只在明確啟用 profile 且 loopback 的 8083 提供；不要在正式服務啟用該 profile。它只驗證模型分類及 OTP service，不等於 STAGEY 訂單流程已完成 OTP 後購票；一般購票／釋票仍需另外端到端驗收。
