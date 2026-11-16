/**
 * 建立 Notion「訂單」資料庫（只需執行一次；本專案開發過程中未執行）
 *
 * 用法（由店主自行執行）：
 *   NOTION_SECRET=... NOTION_PARENT_PAGE_ID=<要放資料庫的頁面ID> node scripts/setup-notion-orders.mjs
 *
 * 執行後把輸出的資料庫 ID 設為環境變數 NOTION_ORDERS_DB_ID。
 * 欄位定義需與 lib/orders/schema.ts 保持一致；說明見 docs/notion-orders-db.md。
 */
import { Client } from '@notionhq/client'

const secret = process.env.NOTION_SECRET
const parent = process.env.NOTION_PARENT_PAGE_ID
if (!secret || !parent) {
  console.error('請設定 NOTION_SECRET 與 NOTION_PARENT_PAGE_ID')
  process.exit(1)
}

const select = (...names) => ({ select: { options: names.map(name => ({ name })) } })
const text = { rich_text: {} }
const notifyOptions = select('未發送', '已發送', '失敗', '略過')

const properties = {
  '訂單編號': { title: {} },
  '付款狀態': select('待付款', '已付款', '付款失敗'),
  '建立時間': { date: {} },
  '商品明細': text,
  '商品資料JSON': text,
  '商品小計': { number: { format: 'number' } },
  '運費': { number: { format: 'number' } },
  '訂單總額': { number: { format: 'number' } },
  '收件人': text,
  '手機': { phone_number: {} },
  'Email': { email: {} },
  '備註': text,
  '配送方式': select('7-ELEVEN 取貨', '郵局寄送'),
  '門市名稱': text,
  '門市店號': text,
  '郵遞區號': text,
  '地址': text,
  '綠界交易編號': text,
  '付款時間': { date: {} },
  '付款方式': text,
  '付款備註': text,
  'LINE通知': notifyOptions,
  'Email通知': notifyOptions,
  '顧客確認信': notifyOptions,
  '通知錯誤': text,
  '出貨狀態': select('未出貨', '已出貨'),
  '寄件單號': text,
}

const notion = new Client({ auth: secret })
const db = await notion.databases.create({
  parent: { type: 'page_id', page_id: parent },
  title: [{ type: 'text', text: { content: '招貓堂訂單' } }],
  properties,
})
console.log('已建立訂單資料庫，NOTION_ORDERS_DB_ID =', db.id.replace(/-/g, ''))
