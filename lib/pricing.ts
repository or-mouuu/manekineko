/**
 * 伺服器端重新查價：只信任商品 ID，價格與庫存一律以 Notion（或本機 mock）為準。
 */
import { fetchCatalog } from './content'
import { effectivePrice } from './orderability'

export interface CheckoutRequestItem {
  productId: string
  quantity?: number
}

export interface PricedLine {
  productId: string
  /** Notion 頁面 ID（付款成功後標記售完用） */
  pageId?: string
  name: string
  unitPrice: number
  /** 老件唯一件，數量固定 1 */
  quantity: 1
  subtotal: number
}

export interface PricedCart {
  lines: PricedLine[]
  itemsTotal: number
  /** 售價已含運，運費固定 0 */
  shippingFee: 0
  total: number
}

export class CheckoutError extends Error {}

export const MAX_ITEMS_PER_ORDER = 20

export async function priceCart(items: CheckoutRequestItem[]): Promise<PricedCart> {
  if (!Array.isArray(items) || items.length === 0) throw new CheckoutError('購物車是空的')
  if (items.length > MAX_ITEMS_PER_ORDER) throw new CheckoutError('單筆訂單商品數量過多')

  const ids = [...new Set(items.map(i => String(i?.productId ?? '').trim()).filter(Boolean))]
  if (ids.length === 0) throw new CheckoutError('購物車是空的')

  const catalog = await fetchCatalog()
  if (catalog.status === 'unavailable') throw new CheckoutError('目前暫停販售，請稍後再試')

  const lines: PricedLine[] = []
  for (const id of ids) {
    const product = catalog.products.find(p => p.id === id)
    if (!product) throw new CheckoutError(`商品 ${id} 已下架或不存在，請從購物車移除`)
    if (!product.orderable) {
      throw new CheckoutError(`「${product.name}」${product.unorderableReason ?? '暫不開放線上訂購'}，請從購物車移除`)
    }
    const unitPrice = effectivePrice(product)
    if (!Number.isInteger(unitPrice) || unitPrice <= 0) {
      throw new CheckoutError(`「${product.name}」售價異常，請從購物車移除`)
    }
    lines.push({
      productId: product.id,
      pageId: product.pageId,
      name: product.name,
      unitPrice,
      quantity: 1,
      subtotal: unitPrice,
    })
  }

  const itemsTotal = lines.reduce((s, l) => s + l.subtotal, 0)
  return { lines, itemsTotal, shippingFee: 0, total: itemsTotal }
}
