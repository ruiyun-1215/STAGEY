# STAGEY 期末展示操作指南

## A. 本機啟動

需求：Node.js/npm、Java 21 與 Maven。請先確認 5174、8082、8083 沒有其他程序占用；不要停止現有程序來騰出埠。

終端機一（repository root，前端）：

```cmd
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 5174 --strictPort
```

終端機二（整合後端；若 8082 已有可用服務，不要重複啟動）：

```cmd
cd /d "C:\Users\ruiyu\OneDrive\文件\GitHub\STAGEY\backend\fairticket-ai-integration"
mvn spring-boot:run
```

要展示固定 D1 樣本時，再開終端機三；只有本機使用此 profile：

```cmd
cd /d "C:\Users\ruiyu\OneDrive\文件\GitHub\STAGEY\backend\fairticket-ai-integration"
mvn spring-boot:run -Dspring-boot.run.profiles=local-repro-demo
```

不需要 D1 時不要啟動第三個服務。以上命令不清除瀏覽器資料、不終止其他程序、不修改原始 FairTicket-AI-main。

## B. 展示網址

- STAGEY：<http://127.0.0.1:5174/>
- STAGEY HashRouter：`#/concerts?region=western`、`#/concerts?region=asian`、`#/seat-view`、`#/exchange`、`#/lost-found`、`#/account`
- Dashboard：<http://127.0.0.1:8082/dashboard.html>
- Simulator：<http://127.0.0.1:8082/simulator.html>
- D1 本機重現：<http://127.0.0.1:8083/local-repro-demo>
- 開發用獨立泳池入口：<http://127.0.0.1:5174/pool.html>

Vite proxy 只在本機 dev server 將 `/api` 轉送到 8082。Render 正式服務使用 `/stagey/` 與同源 `/api/...`，不可將 localhost 設成公開 API base。

## C. 一般購票與模擬付款

1. 從歐美／日韓活動選活動、場次及票區，進入購票頁。
2. 後端風險檢查通過（LOW）後，依頁面流程取得報價，再選擇模擬付款成功／失敗情境。
3. 明確說明「風險檢查通過」不等於訂單成立；付款沒有連接真實金流，票券與訂單是瀏覽器端示範資料。
4. 若 FairTicket API 不可用或回應錯誤，流程 fail-closed；不要改用前端選項宣稱後端判定已通過。

## D. FairTicket LOW、MEDIUM、HIGH 與 OTP

- 從一般購票或官方釋票流程觀察後端風險決策；同一服務累積行為資料，結果依實際互動而異，不保證每次固定得到指定等級。
- LOW：可進入 STAGEY 後續報價流程，並非付款成功。
- MEDIUM：需輸入有效 OTP 才可繼續。整合服務沒有簡訊／Email 傳遞，公開部署不提供測試碼，缺少有效 OTP 時必須拒絕放行。
- HIGH：拒絕購票，不建立後續報價。
- D1 頁提供固定合成 LOW/MEDIUM/HIGH 樣本和本機 OTP service 重現。只在 8083 使用；回應中的測試碼不可截圖公開或當作正式購票 OTP。
- Dashboard 查看分開的風險統計；Simulator 操作的是合成資料，不是實際購票 AI 準確率。

## E. 退票、釋票池與會員切換

1. 使用具備示範資料的會員查看已付款票券。
2. 依頁面資格操作官方退票示範；符合條件的票券失效後，原價進入釋票池。
3. 切換示範會員，觀察各會員的瀏覽器端訂單與票券隔離。
4. 從另一會員檢視釋票池及購買流程；釋票同樣先做 FairTicket 風險檢查，MEDIUM 沒有可公開取得的 OTP。

## F. 座位視角、失物招領與會員中心

- 由活動詳情或導覽進入座位視角，查看場館示意、票區與視角切換。
- 失物招領頁可搜尋公告及查看模擬認領操作；不代表真實場館保管或通知服務。
- 會員中心查看示範會員資訊、票券／訂單等瀏覽器端資料；會員選擇不是真正登入。

## G. 展示失敗備援與順序

1. 展示前先確認 5174、8082、8083 的既有狀態；若埠被占用，不要關閉他人程序，改用可用本機埠並確認 Vite proxy 仍指向 8082。
2. 優先啟動／確認整合後端 8082，再啟動前端 5174；以首頁、活動、會員頁確認基本導覽。
3. 後端不能連線時，只展示前端瀏覽及模擬資料，說明 FairTicket 後端未連線且購票 fail-closed；不要把本機情境模擬說成 AI 判定。
4. 若無法完成一般 MEDIUM OTP，切至 D1 8083 展示固定樣本與原 OTP service；清楚說明 D1 不是完整 STAGEY 交易。
5. 若公開或網路服務不可用，回到本機演示和文件說明。不要清除 LocalStorage、覆蓋使用者資料或聲稱公開部署已成功。

## H. 課堂原型限制

STAGEY 不代表拓元官方服務。活動、會員、訂單、付款、電子票、退票與失物招領均為示範；沒有正式會員、資料庫、簡訊／Email OTP 或金流。FairTicket 風險模型及 Dashboard/Simulator/D1 樣本不代表商用防黃牛安全或實際準確率。公開展示 MEDIUM 無 OTP delivery，必須保持拒絕放行。
