#!/usr/bin/env node
// 為已存在的 Notion 商品資料庫新增「商品圖片網址」欄位
import { Client } from '@notionhq/client'
import { readFileSync } from 'fs'
import { resolve } from 'path'

// 手動讀取 .env.local
const envPath = resolve(process.cwd(), '.env.local')
const envText = readFileSync(envPath, 'utf-8')
for (const line of envText.split('\n')) {
  const [key, ...rest] = line.split('=')
  if (key && !key.startsWith('#') && rest.length) {
    process.env[key.trim()] = rest.join('=').trim()
  }
}

const notion = new Client({ auth: process.env.NOTION_SECRET })
const DB_ID = process.env.NOTION_PRODUCTS_DB_ID

if (!DB_ID) { console.error('缺少 NOTION_PRODUCTS_DB_ID'); process.exit(1) }

console.log('新增「商品圖片網址」欄位到商品資料庫...')

await notion.databases.update({
  database_id: DB_ID,
  properties: {
    '商品圖片網址': { rich_text: {} },
  },
})

console.log('✅ 完成！')
console.log('   現在可以在 Notion 商品資料庫看到「商品圖片網址」欄位。')
console.log('   在該欄位貼上 Cloudinary 網址（多張照片請每行一個），網站將自動使用。')
