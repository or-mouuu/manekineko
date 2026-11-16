import { NextRequest, NextResponse } from 'next/server'
import { verifyCheckMacValue, IS_ECPAY_STAGING } from '@/lib/ecpay'
import { getOrderStore, type Order } from '@/lib/orders'
import { isoTaipei } from '@/lib/time'

/**
 * 綠界付款結果通知（ReturnURL）：由綠界伺服器 POST。
 * 回應規範：處理成功回 `1|OK`；否則回 `0|錯誤訊息`，綠界會再重送。
 *
 * 檢查順序：CheckMacValue（固定時間比對）→ MerchantID → 訂單存在 → 冪等（已付款直接回 1|OK）
 * → 金額與訂單總額一致 → 模擬付款處理 → 更新付款狀態 → 標記售完 → 發送通知（失敗不影響回應）
 */
function reply(ok: boolean, msg = 'OK') {
  return new NextResponse(ok ? '1|OK' : `0|${msg}`, {
    status: 200,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}

/** 綠界 PaymentDate 為「yyyy/MM/dd HH:mm:ss」臺灣時間 */
function toIsoFromEcpay(d: string | undefined): string {
  const m = d?.match(/^(\d{4})\/(\d{2})\/(\d{2}) (\d{2}):(\d{2}):(\d{2})$/)
  return m ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}+08:00` : isoTaipei()
}

export async function POST(req: NextRequest) {
  const body = await req.text()
  const params = Object.fromEntries(new URLSearchParams(body)) as Record<string, string>
  const { CheckMacValue, ...rest } = params
  const no = params.MerchantTradeNo ?? ''

  if (!CheckMacValue || !verifyCheckMacValue(rest, CheckMacValue)) {
    console.error('[ECPay notify] CheckMacValue 驗證失敗', { MerchantTradeNo: no })
    return reply(false, 'CheckMacValueError')
  }
  if (params.MerchantID !== process.env.ECPAY_MERCHANT_ID) {
    console.error('[ECPay notify] MerchantID 不符', { MerchantTradeNo: no })
    return reply(false, 'MerchantIDError')
  }

  const store = await getOrderStore()
  if (!store) return reply(false, 'OrderStoreUnavailable')

  let order: Order | null
  try {
    order = await store.get(no)
  } catch (err) {
    console.error('[ECPay notify] 讀取訂單失敗', no, err)
    return reply(false, 'OrderStoreError')
  }
  if (!order) {
    console.error('[ECPay notify] 找不到訂單', no)
    return reply(false, 'OrderNotFound')
  }

  // 冪等：已付款的訂單不重複處理（避免重複標售完、重複通知）
  if (order.paymentStatus === '已付款') return reply(true)

  if (Number(params.TradeAmt) !== order.total) {
    console.error('[ECPay notify] 金額不符', { no, TradeAmt: params.TradeAmt, total: order.total })
    await store.update(no, { paymentNote: `金額不符：綠界 ${params.TradeAmt}／訂單 ${order.total}` }).catch(() => {})
    return reply(false, 'TradeAmtError')
  }

  const isSimulated = params.SimulatePaid === '1'
  const allowSimulated = IS_ECPAY_STAGING && process.env.ECPAY_ALLOW_SIMULATED_PAYMENT === 'true'
  if (isSimulated && !allowSimulated) {
    // 綠界後台「模擬付款」不是真實付款：只記錄，不改為已付款
    console.warn('[ECPay notify] 收到模擬付款通知，未視為付款', no)
    await store.update(no, { paymentNote: `收到模擬付款通知（${params.PaymentDate ?? ''}），未視為真實付款` })
      .catch(err => console.error('[ECPay notify] 記錄模擬付款失敗', err))
    return reply(true)
  }

  try {
    if (params.RtnCode === '1') {
      await store.update(no, {
        paymentStatus: '已付款',
        tradeNo: params.TradeNo ?? '',
        paidAt: toIsoFromEcpay(params.PaymentDate),
        paymentType: params.PaymentType ?? '',
        paymentNote: isSimulated ? '測試環境模擬付款（ECPAY_ALLOW_SIMULATED_PAYMENT=true）' : '',
      })
      const paidOrder: Order = { ...order, paymentStatus: '已付款' }
      await markSoldOut(paidOrder)
      await afterPaid(no)
    } else {
      await store.update(no, {
        paymentStatus: '付款失敗',
        tradeNo: params.TradeNo ?? '',
        paymentType: params.PaymentType ?? '',
        paymentNote: `RtnCode ${params.RtnCode ?? ''}：${params.RtnMsg ?? ''}`.slice(0, 500),
      })
    }
  } catch (err) {
    console.error('[ECPay notify] 更新訂單失敗', no, err)
    return reply(false, 'OrderUpdateError')
  }

  return reply(true)
}

/** 付款成功後將商品在 Notion 標為售完；失敗只記錄，不影響付款結果 */
async function markSoldOut(order: Order) {
  if (!process.env.NOTION_SECRET || !process.env.NOTION_PRODUCTS_DB_ID) return
  const { markProductSoldOut } = await import('@/lib/notion')
  for (const line of order.lines) {
    if (!line.pageId) continue
    try {
      await markProductSoldOut(line.pageId)
    } catch (err) {
      console.error('[ECPay notify] 標記售完失敗，請手動處理', line.productId, err)
    }
  }
}

/** 付款成功後續動作：訂單已存檔，再發通知；通知失敗只記錄，不影響回 1|OK */
async function afterPaid(no: string) {
  console.log('[ECPay notify] 付款成功', no)
  try {
    const { notifyOrderPaid } = await import('@/lib/notify')
    await notifyOrderPaid(no)
  } catch (err) {
    console.error('[ECPay notify] 通知發送流程錯誤（可用管理 API 重送）', no, err)
  }
}
