/**
 * 商品可否線上下單的判斷（伺服器端，前台與結帳共用同一套規則）
 *
 * 判斷順序：
 * 1. 示範商品（mock）在正式環境一律不可下單；本機開發可下單以便測試流程。
 * 2. 售價空白或 0 → 不可下單。
 * 3. 庫存「售完」→ 不可下單。
 * 4. Notion 可選欄位「可下單」（checkbox）存在且未勾選 → 不可下單。
 * 5. Notion 可選欄位「配送規則」為「未定」「需洽詢」「不配送」→ 不可下單。
 * 6. 未設定「可下單」欄位（或未勾選以外的情況）時，品名／尺寸含大型家具關鍵字
 *    （例如「餐椅」）視為配送規則未定 → 不可下單。若店主在 Notion 勾選「可下單」，
 *    表示已確認可配送，關鍵字判斷不再套用。
 */
import type { Product, RawProduct } from './types'

export const UNDECIDED_SHIPPING_RULES = ['未定', '需洽詢', '不配送', '待確認']

/** 大型家具等配送規則尚未決定的關鍵字 */
export const UNDECIDED_SHIPPING_KEYWORDS = ['餐椅', '椅子', '桌子', '餐桌', '櫃子', '櫥櫃', '大型家具', '家具']

export function effectivePrice(p: Pick<RawProduct, 'price' | 'salePrice'>): number {
  return p.salePrice && p.salePrice > 0 ? p.salePrice : p.price
}

export function evaluateOrderable(p: RawProduct): Product {
  const reason = unorderableReason(p)
  return { ...p, orderable: reason === null, unorderableReason: reason }
}

function unorderableReason(p: RawProduct): string | null {
  if (p.isDemo && process.env.NODE_ENV === 'production') return '示範商品，不開放訂購'
  if (!p.price || p.price <= 0 || !Number.isFinite(p.price)) return '尚未設定售價'
  if (p.stock === 'out') return '已售完'
  if (p.orderableFlag === false) return '店主尚未開放線上訂購'
  const rule = (p.shippingRule ?? '').trim()
  if (rule && UNDECIDED_SHIPPING_RULES.includes(rule)) return '配送方式尚未確定'
  if (p.orderableFlag !== true) {
    const text = `${p.name} ${p.size}`
    if (UNDECIDED_SHIPPING_KEYWORDS.some(k => text.includes(k))) return '配送方式尚未確定'
  }
  return null
}
