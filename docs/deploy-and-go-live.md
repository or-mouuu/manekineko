# 部署與上線步驟（Vercel＋綠界）

> 本文件只說明步驟，開發過程中沒有部署、沒有切換正式環境。

## 1. 事前準備

| 項目 | 用途 | 對應環境變數 |
|---|---|---|
| Notion integration | 讀商品、寫訂單、標售完 | `NOTION_SECRET` |
| Notion 商品資料庫（已存在） | 商品資料 | `NOTION_PRODUCTS_DB_ID` |
| Notion 訂單資料庫（需新建，見 `docs/notion-orders-db.md`） | 保存訂單 | `NOTION_ORDERS_DB_ID` |
| 綠界商店（先用測試、上線前申請正式） | 信用卡收款 | `ECPAY_MERCHANT_ID`、`ECPAY_HASH_KEY`、`ECPAY_HASH_IV` |
| LINE 官方帳號＋Messaging API channel | 店主 LINE 通知 | `LINE_CHANNEL_ACCESS_TOKEN`、`LINE_OWNER_USER_ID` |
| Email 服務（例如 Resend）與已驗證的寄件網域 | 店主 Email、顧客確認信 | `EMAIL_PROVIDER`、`RESEND_API_KEY`、`EMAIL_FROM`、`OWNER_EMAIL` |
| 正式網域（或 Vercel 網址） | 綠界回呼 | `NEXT_PUBLIC_BASE_URL` |

訂單資料庫與商品資料庫都要在 Notion「連線」中加入網站使用的 integration（商品資料庫需要「更新」權限才能標售完）。

## 2. Vercel 部署步驟

1. 在 Vercel 匯入此 Git 儲存庫（Framework 自動偵測為 Next.js，Root Directory 指向本專案目錄）。
2. Project Settings → Environment Variables 填入下表變數（Production 與 Preview 可分開設定；Preview 建議用綠界測試值）。
3. 部署後確認日誌沒有 `[env] 結帳已停用` 的錯誤。
4. 將 `NEXT_PUBLIC_BASE_URL` 設為實際網址後重新部署（此變數在建置時寫入前端）。

## 3. 環境變數清單

| 變數 | 必填 | 說明 |
|---|---|---|
| `NOTION_SECRET` | 正式必填 | Notion integration secret（機密） |
| `NOTION_PRODUCTS_DB_ID` | 正式必填 | 商品資料庫 ID |
| `NOTION_ORDERS_DB_ID` | 正式必填 | 訂單資料庫 ID；缺少時正式環境拒絕結帳 |
| `NOTION_BLOG_DB_ID` | 選填 | 部落格資料庫 ID |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | 選填 | 圖片 CDN |
| `ECPAY_MERCHANT_ID` / `ECPAY_HASH_KEY` / `ECPAY_HASH_IV` | 必填 | 綠界商店資料（正式值為機密） |
| `ECPAY_USE_STAGING` | 必填 | `true`＝測試環境；`false`＝正式環境 |
| `ECPAY_ALLOW_SIMULATED_PAYMENT` | 選填 | 只在測試環境有效，`true` 時把綠界後台「模擬付款」視為已付款 |
| `NEXT_PUBLIC_BASE_URL` | 正式必填 | `https://` 開頭的網站網址；缺少時結帳停用 |
| `LINE_CHANNEL_ACCESS_TOKEN` / `LINE_OWNER_USER_ID` | 選填 | 未設定時略過 LINE 通知 |
| `EMAIL_PROVIDER` / `RESEND_API_KEY` / `EMAIL_FROM` / `OWNER_EMAIL` | 選填 | 未設定時略過 Email 通知 |
| `NOTIFY_CUSTOMER_EMAIL` | 選填 | `true` 才寄顧客確認信 |
| `SHOP_CONTACT_EMAIL` | 選填 | 顧客看到的聯絡信箱 |
| `SHIP_WITHIN_BUSINESS_DAYS` | 選填 | 出貨天數，決定後再設定 |
| `ADMIN_TOKEN` | 建議 | 通知重送 API 的 Bearer token（≥16 字元隨機字串） |

## 4. 綠界測試環境完整測試清單

環境：`ECPAY_USE_STAGING=true`、綠界公開測試商店（2000132）、部署到可公開連線的網址（Vercel Preview）。
測試信用卡號、有效期限與 3D 驗證碼請依綠界開發者文件公布的測試資料。

### 下單前

- [ ] 商品頁：缺售價、售完、「可下單」未勾選、配送規則未定（例如餐椅）的商品顯示「暫不開放線上訂購」，無法加入購物車。
- [ ] 購物車：沒有運費列，顯示「售價已含運」與「僅接受信用卡」。
- [ ] 表單驗證：手機格式錯誤、Email 錯誤、7-ELEVEN 店號不是 6 碼、郵局地址空白時，伺服器回傳欄位錯誤。
- [ ] 竄改測試：在瀏覽器修改 localStorage 的價格後結帳，綠界頁面金額仍為 Notion 售價。
- [ ] 把購物車中的商品在 Notion 改成售完後結帳，應被拒絕。

### 付款成功

- [ ] 送出後 Notion 訂單資料庫出現一筆「待付款」訂單，品名、單價、運費 0、總額、收件與配送資料正確。
- [ ] 綠界付款頁只顯示信用卡。
- [ ] 用測試卡付款成功後，瀏覽器轉到 `/thank-you?order=...`，顯示「感謝您的訂購」，購物車已清空。
- [ ] 訂單變為「已付款」，有綠界交易編號、付款時間、付款方式。
- [ ] 商品資料庫該商品「庫存」變為「售完」，前台顯示已售完。
- [ ] 店主收到 LINE（不含地址與手機）與 Email（含完整配送資料）；訂單「LINE通知」「Email通知」為「已發送」。
- [ ] 未設定 LINE／Email 時，通知欄位為「略過」，付款流程仍正常。

### 付款失敗

- [ ] 在綠界付款頁取消或使用會失敗的測試資料：訂單變為「付款失敗」，付款備註記錄 RtnCode／RtnMsg。
- [ ] 感謝頁顯示「付款未完成」與「返回購物車重試」；購物車沒有被清空。
- [ ] 尚未收到綠界通知時，感謝頁顯示「付款結果確認中」。

### 重複通知與異常

- [ ] 綠界重送同一筆付款成功通知：回 `1|OK`，不重複標售完、不重複發通知。
- [ ] 竄改 CheckMacValue 或金額後 POST 到 `/api/ecpay/notify`：回 `0|...`，訂單狀態不變。
- [ ] 綠界後台「模擬付款」：`ECPAY_ALLOW_SIMULATED_PAYMENT` 未開啟時只在付款備註記錄，不改為已付款；開啟後視為已付款並註明模擬。
- [ ] 通知重送：`curl -X POST -H "Authorization: Bearer <ADMIN_TOKEN>" <網址>/api/admin/orders/<訂單編號>/notify`；沒有或錯誤的 token 回 401。
- [ ] 暫時拿掉 `NOTION_ORDERS_DB_ID`（正式模式）時，結帳顯示暫停並不導向綠界。

## 5. 切換正式環境步驟（上線當天）

1. 綠界正式商店審核通過，於綠界廠商後台取得正式 MerchantID／HashKey／HashIV。
2. 在 Vercel **Production** 環境變數中：
   - 換成正式 `ECPAY_MERCHANT_ID`、`ECPAY_HASH_KEY`、`ECPAY_HASH_IV`
   - `ECPAY_USE_STAGING=false`
   - 刪除或設為 `false`：`ECPAY_ALLOW_SIMULATED_PAYMENT`
   - 確認 `NEXT_PUBLIC_BASE_URL` 為正式 https 網域
3. 重新部署 Production，確認日誌沒有 `[env] 結帳已停用`。
4. 以小額商品實際刷卡一筆，確認訂單、售完、通知都正常，再於綠界後台辦理退款（退款流程見營運需求文件）。
5. 若有問題：把 `ECPAY_USE_STAGING` 改回 `true` 並換回測試值、重新部署，或暫時在 Notion 取消商品「可下單」。

## 6. 已知限制

- 老件唯一件可能被兩位顧客同時下單並付款（第一版沒有庫存鎖定）；若發生，店主需聯絡後到付款的顧客並退款。
- 顧客出貨通知、退款通知尚未自動發送。
- 本機開發時綠界無法連到 localhost 回呼，付款回呼需在可公開連線的網址測試。
