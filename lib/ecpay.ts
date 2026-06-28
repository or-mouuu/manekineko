import crypto from 'crypto'
import type { CartItem } from './cart'

const IS_STAGING = process.env.ECPAY_USE_STAGING !== 'false'

export const ECPAY_CHECKOUT_URL = IS_STAGING
  ? 'https://payment-stage.ecpay.com.tw/Cashier/AioCheckout/V5'
  : 'https://payment.ecpay.com.tw/Cashier/AioCheckout/V5'

// ECPay 要求 .NET 風格的 URL encoding
function dotNetUrlEncode(str: string): string {
  return encodeURIComponent(str)
    .replace(/%20/g, '+')
    .replace(/!/g, '%21')
    .replace(/'/g, '%27')
    .replace(/\(/g, '%28')
    .replace(/\)/g, '%29')
    .replace(/\*/g, '%2a')
    .replace(/~/g, '%7e')
    .toLowerCase()
}

export function createCheckMacValue(
  params: Record<string, string>,
  hashKey: string,
  hashIV: string,
): string {
  const sorted = Object.keys(params)
    .sort()
    .map(k => `${k}=${params[k]}`)
    .join('&')
  const raw = `HashKey=${hashKey}&${sorted}&HashIV=${hashIV}`
  return crypto.createHash('sha256').update(dotNetUrlEncode(raw)).digest('hex').toUpperCase()
}

export function verifyCheckMacValue(
  params: Record<string, string>,
  expected: string,
): boolean {
  const computed = createCheckMacValue(
    params,
    process.env.ECPAY_HASH_KEY!,
    process.env.ECPAY_HASH_IV!,
  )
  return computed === expected
}

function formatDate(d: Date): string {
  const p = (n: number, l = 2) => String(n).padStart(l, '0')
  return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

function generateTradeNo(): string {
  const p = (n: number, l = 2) => String(n).padStart(l, '0')
  const d = new Date()
  // MNK + 14 digits = 17 chars（ECPay 上限 20 chars）
  return `MNK${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`
}

export interface ECPayFormData {
  url: string
  params: Record<string, string>
}

export function buildECPayFormData(items: CartItem[]): ECPayFormData {
  const merchantId = process.env.ECPAY_MERCHANT_ID!
  const hashKey = process.env.ECPAY_HASH_KEY!
  const hashIV = process.env.ECPAY_HASH_IV!
  const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL ?? 'http://localhost:3000').replace(/\/$/, '')

  const totalAmount = items.reduce((sum, i) => sum + i.price * i.quantity, 0)
  // ECPay 商品名用 # 分隔，單一商品不超過 50 字
  const itemName = items.map(i => `${i.name} x${i.quantity}`).join('#')

  const params: Record<string, string> = {
    MerchantID:        merchantId,
    MerchantTradeNo:   generateTradeNo(),
    MerchantTradeDate: formatDate(new Date()),
    PaymentType:       'aio',
    TotalAmount:       String(totalAmount),
    TradeDesc:         '招貓堂商品訂購',
    ItemName:          itemName,
    ReturnURL:         `${baseUrl}/api/ecpay/notify`,   // ECPay 非同步通知（伺服器收）
    OrderResultURL:    `${baseUrl}/thank-you`,            // 瀏覽器跳轉（付款後）
    ChoosePayment:     'ALL',
    EncryptType:       '1',
  }

  params.CheckMacValue = createCheckMacValue(params, hashKey, hashIV)

  return { url: ECPAY_CHECKOUT_URL, params }
}
