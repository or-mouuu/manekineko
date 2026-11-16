/**
 * 訂單儲存選擇：
 * - 有 NOTION_SECRET + NOTION_ORDERS_DB_ID → Notion 訂單資料庫（正式環境唯一允許的方案）
 * - 非正式環境且未設定 → 本機檔案 .data/orders.json（開發測試用）
 * - 正式環境且未設定 → 回傳 null，結帳必須拒絕，避免訂單遺失
 */
import type { OrderStore } from './types'

let cached: OrderStore | null | undefined

export async function getOrderStore(): Promise<OrderStore | null> {
  if (cached !== undefined) return cached
  const secret = process.env.NOTION_SECRET
  const dbId = process.env.NOTION_ORDERS_DB_ID
  if (secret && dbId) {
    const { NotionOrderStore } = await import('./notion-store')
    cached = new NotionOrderStore(dbId, secret)
  } else if (process.env.NODE_ENV !== 'production') {
    const { LocalFileOrderStore } = await import('./local-store')
    cached = new LocalFileOrderStore()
  } else {
    console.error('[orders] 正式環境未設定 NOTION_ORDERS_DB_ID，停用結帳')
    cached = null
  }
  return cached
}

export * from './types'
