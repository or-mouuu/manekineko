import type { PricedLine } from '../pricing'

export type PaymentStatus = '待付款' | '已付款' | '付款失敗'
export type ShippingMethod = 'seven' | 'post'
export type ShipmentStatus = '未出貨' | '已出貨'
/** 通知發送狀態：未設定通道時記為「略過」 */
export type NotifyStatus = '未發送' | '已發送' | '失敗' | '略過'

export const SHIPPING_METHOD_LABEL: Record<ShippingMethod, string> = {
  seven: '7-ELEVEN 取貨',
  post: '郵局寄送',
}

export interface Recipient {
  name: string
  phone: string
  email: string
  note: string
}

export interface ShippingInfo {
  method: ShippingMethod
  /** 7-ELEVEN 門市名稱 */
  storeName?: string
  /** 7-ELEVEN 店號 */
  storeId?: string
  /** 郵局寄送：郵遞區號 */
  zip?: string
  /** 郵局寄送：地址 */
  address?: string
}

export interface Order {
  merchantTradeNo: string
  /** 建立時間（ISO，+08:00） */
  createdAt: string
  /** 成交當下的品名、單價、數量、小計 */
  lines: PricedLine[]
  itemsTotal: number
  /** 售價已含運，固定 0 */
  shippingFee: number
  total: number
  recipient: Recipient
  shipping: ShippingInfo
  paymentStatus: PaymentStatus
  /** 綠界交易編號 */
  tradeNo?: string
  paidAt?: string
  paymentType?: string
  /** 付款備註（例如模擬付款、失敗訊息） */
  paymentNote?: string
  notifyLine?: NotifyStatus
  notifyEmail?: NotifyStatus
  notifyCustomer?: NotifyStatus
  /** 通知失敗的錯誤摘要 */
  notifyError?: string
  /** 出貨狀態與寄件單號：由店主在 Notion 手動填寫 */
  shipmentStatus?: ShipmentStatus
  trackingNo?: string
}

export type OrderPatch = Partial<Omit<Order, 'merchantTradeNo' | 'createdAt' | 'lines'>>

export interface OrderStore {
  readonly name: string
  create(order: Order): Promise<void>
  get(merchantTradeNo: string): Promise<Order | null>
  update(merchantTradeNo: string, patch: OrderPatch): Promise<void>
}
