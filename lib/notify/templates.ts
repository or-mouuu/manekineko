/**
 * 通知範本（依營運需求 2-3 節草稿 A／B／C，文案尚待店主確認）。
 * 出貨期限的工作天數尚未決定：設定 SHIP_WITHIN_BUSINESS_DAYS 後才顯示天數。
 */
import { SHIPPING_METHOD_LABEL, type Order } from '../orders/types'

const money = (n: number) => `NT$${n.toLocaleString('en-US')}`
const shipFeeText = (o: Order) => (o.shippingFee === 0 ? '已含運' : `運費 ${money(o.shippingFee)}`)

function shipDeadlineText(): string | null {
  const n = Number(process.env.SHIP_WITHIN_BUSINESS_DAYS)
  return Number.isInteger(n) && n > 0 ? `付款後 ${n} 個工作天內` : null
}

export function shippingDetail(o: Order): string {
  const s = o.shipping
  if (s.method === 'seven') return `7-ELEVEN 取貨：${s.storeName ?? ''}（店號 ${s.storeId ?? ''}）`
  return `郵局寄送：${s.zip ?? ''} ${s.address ?? ''}`
}

function orderLink(o: Order): string | null {
  const base = process.env.NEXT_PUBLIC_BASE_URL?.replace(/\/$/, '')
  return base ? `${base}/thank-you?order=${encodeURIComponent(o.merchantTradeNo)}` : null
}

/** A. 店主 LINE：短訊息，不含完整地址與手機 */
export function ownerLineText(o: Order): string {
  const items = o.lines.map(l => `${l.name} ×${l.quantity}`).join('、')
  const deadline = shipDeadlineText()
  return [
    '【招貓堂】新訂單已付款',
    `訂單：${o.merchantTradeNo}`,
    `商品：${items}`,
    `金額：${money(o.total)}（${shipFeeText(o)}）`,
    `收件：${o.recipient.name}｜${SHIPPING_METHOD_LABEL[o.shipping.method]}`,
    deadline ? `請於${deadline}出貨，詳細資料見 Email。` : '詳細資料見 Email。',
  ].join('\n').slice(0, 4900)
}

export interface EmailContent {
  subject: string
  text: string
}

/** B. 店主 Email：完整資料 */
export function ownerEmail(o: Order): EmailContent {
  const deadline = shipDeadlineText()
  const link = orderLink(o)
  const text = [
    `付款狀態：${o.paymentStatus}（${o.paidAt ?? ''}，綠界交易編號 ${o.tradeNo ?? ''}）`,
    o.paymentNote ? `付款備註：${o.paymentNote}` : null,
    '',
    '商品明細',
    ...o.lines.map(l => `- ${l.productId} ${l.name} ×${l.quantity}　${money(l.unitPrice)}`),
    `小計 ${money(o.itemsTotal)}　運費 ${shipFeeText(o)}　合計 ${money(o.total)}`,
    '',
    '收件資訊',
    `姓名：${o.recipient.name}　手機：${o.recipient.phone}　Email：${o.recipient.email}`,
    `配送：${shippingDetail(o)}`,
    `備註：${o.recipient.note || '無'}`,
    `出貨狀態：${o.shipmentStatus ?? '未出貨'}　寄件單號：${o.trackingNo || '（尚未填寫）'}`,
    '',
    deadline ? `出貨期限：${deadline}` : null,
    '出貨後請在 Notion 訂單填寫「出貨狀態」與「寄件單號」。',
    link ? `訂單狀態：${link}` : null,
  ].filter((l): l is string => l !== null).join('\n')
  return { subject: `【招貓堂】新訂單 ${o.merchantTradeNo}｜${money(o.total)}｜${o.paymentStatus}`, text }
}

/** C. 顧客訂單確認信（預設關閉，NOTIFY_CUSTOMER_EMAIL=true 開啟） */
export function customerEmail(o: Order): EmailContent {
  const deadline = shipDeadlineText()
  const contact = process.env.SHOP_CONTACT_EMAIL || process.env.OWNER_EMAIL || ''
  const ship = o.shipping.method === 'seven'
    ? `7-ELEVEN ${o.shipping.storeName ?? ''}`
    : '郵局寄送'
  const text = [
    `${o.recipient.name} 您好，感謝您在招貓堂訂購，付款已確認完成。`,
    '',
    `訂單編號：${o.merchantTradeNo}`,
    ...o.lines.map(l => `${l.name} ×${l.quantity}　${money(l.unitPrice)}`),
    `合計：${money(o.total)}（${shipFeeText(o)}）`,
    `配送：${ship}`,
    '',
    `本店商品為日本老件，我們會親手仔細包裝${deadline ? `，於${deadline}寄出` : '後寄出'}，出貨時會再通知您寄件單號。`,
    contact ? `如有任何問題，請直接回覆此信或來信 ${contact}。` : '如有任何問題，請直接回覆此信。',
    '',
    '招貓堂',
  ].join('\n')
  return { subject: `招貓堂｜已收到您的訂單 ${o.merchantTradeNo}`, text }
}
