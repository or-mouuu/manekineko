'use server'

import { buildECPayFormData, generateTradeNo, type ECPayFormData } from '@/lib/ecpay'
import { priceCart, CheckoutError, type CheckoutRequestItem } from '@/lib/pricing'

export type CheckoutResult =
  | { ok: true; form: ECPayFormData; merchantTradeNo: string }
  | { ok: false; error: string }

function getBaseUrl(): string | null {
  const url = process.env.NEXT_PUBLIC_BASE_URL?.trim()
  if (url) return url
  // 正式環境不得預設成 localhost
  return process.env.NODE_ENV === 'production' ? null : 'http://localhost:3000'
}

/**
 * 結帳：client 只送商品 ID（數量一律視為 1），金額由伺服器重新查價。
 * 錯誤以回傳值表示（正式環境 server action 丟出的錯誤訊息會被遮蔽）。
 */
export async function startCheckout(items: CheckoutRequestItem[]): Promise<CheckoutResult> {
  try {
    const baseUrl = getBaseUrl()
    if (!baseUrl) {
      console.error('[checkout] 未設定 NEXT_PUBLIC_BASE_URL，停用結帳')
      return { ok: false, error: '目前暫停線上結帳，請稍後再試' }
    }

    const cart = await priceCart(items)
    const merchantTradeNo = generateTradeNo()
    const form = buildECPayFormData(
      { merchantTradeNo, createdAt: new Date(), total: cart.total, lines: cart.lines },
      baseUrl,
    )
    return { ok: true, form, merchantTradeNo }
  } catch (err) {
    if (err instanceof CheckoutError) return { ok: false, error: err.message }
    console.error('[checkout] 結帳失敗', err)
    return { ok: false, error: '結帳時發生錯誤，請稍後再試' }
  }
}
