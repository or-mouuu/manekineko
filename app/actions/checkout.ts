'use server'

import { buildECPayFormData, generateTradeNo, type ECPayFormData } from '@/lib/ecpay'
import { priceCart, CheckoutError, type CheckoutRequestItem } from '@/lib/pricing'
import { getOrderStore, type Order } from '@/lib/orders'
import { validateCheckoutForm, type CheckoutFormInput } from '@/lib/orders/validate'
import { isoTaipei } from '@/lib/time'
import { checkCheckoutEnv } from '@/lib/env'

export type CheckoutResult =
  | { ok: true; form: ECPayFormData; merchantTradeNo: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> }


/**
 * 結帳流程：
 * 1. 驗證收件與配送資料
 * 2. 只信任商品 ID，伺服器重新查價（數量固定 1、運費 0）
 * 3. 先存「待付款」訂單（保存成交當下價格），存檔成功才產生綠界付款表單
 * 錯誤以回傳值表示（正式環境 server action 丟出的錯誤訊息會被遮蔽）。
 */
export async function startCheckout(
  items: CheckoutRequestItem[],
  form: CheckoutFormInput,
): Promise<CheckoutResult> {
  try {
    const env = checkCheckoutEnv()
    if (!env.ok || !env.baseUrl) {
      console.error('[checkout] 環境變數不完整，停用結帳：', env.problems.join('；'))
      return { ok: false, error: '目前暫停線上結帳，請稍後再試' }
    }
    const baseUrl = env.baseUrl

    const store = await getOrderStore()
    if (!store) return { ok: false, error: '目前暫停線上結帳，請稍後再試' }

    const validated = validateCheckoutForm(form ?? {})
    if (!validated.ok) {
      return { ok: false, error: '請確認收件資料', fieldErrors: validated.errors }
    }

    const cart = await priceCart(items)

    // 訂單編號含隨機碼；極少數碰撞時重試
    const now = new Date()
    let order: Order | null = null
    for (let attempt = 0; attempt < 3 && !order; attempt++) {
      const candidate: Order = {
        merchantTradeNo: generateTradeNo(now),
        createdAt: isoTaipei(now),
        lines: cart.lines,
        itemsTotal: cart.itemsTotal,
        shippingFee: cart.shippingFee,
        total: cart.total,
        recipient: validated.recipient,
        shipping: validated.shipping,
        paymentStatus: '待付款',
        notifyLine: '未發送',
        notifyEmail: '未發送',
        notifyCustomer: '未發送',
        shipmentStatus: '未出貨',
        trackingNo: '',
      }
      if (await store.get(candidate.merchantTradeNo)) continue
      await store.create(candidate)
      order = candidate
    }
    if (!order) throw new Error('無法產生不重複的訂單編號')

    const ecpayForm = buildECPayFormData(
      { merchantTradeNo: order.merchantTradeNo, createdAt: now, total: order.total, lines: order.lines },
      baseUrl,
    )
    return { ok: true, form: ecpayForm, merchantTradeNo: order.merchantTradeNo }
  } catch (err) {
    if (err instanceof CheckoutError) return { ok: false, error: err.message }
    console.error('[checkout] 結帳失敗', err)
    return { ok: false, error: '結帳時發生錯誤，請稍後再試' }
  }
}
