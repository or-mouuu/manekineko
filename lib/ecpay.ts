import crypto from 'crypto'
import { formatTaipei, taipeiParts } from './time'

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
  const hashKey = process.env.ECPAY_HASH_KEY
  const hashIV = process.env.ECPAY_HASH_IV
  // 未設定金鑰時一律驗證失敗，避免以字串 "undefined" 計算出可被偽造的檢查碼
  if (!hashKey || !hashIV) return false
  const computed = createCheckMacValue(params, hashKey, hashIV)
  return timingSafeEqualHex(computed, String(expected ?? '').toUpperCase())
}

/** 固定時間比對，避免以回應時間推測檢查碼 */
function timingSafeEqualHex(a: string, b: string): boolean {
  const ba = Buffer.from(a, 'utf8')
  const bb = Buffer.from(b, 'utf8')
  if (ba.length !== bb.length) {
    crypto.timingSafeEqual(ba, ba) // 長度不同時仍執行一次比對，降低時間差
    return false
  }
  return crypto.timingSafeEqual(ba, bb)
}

export const IS_ECPAY_STAGING = IS_STAGING

const TRADE_NO_ALPHABET = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ'

/**
 * 產生訂單編號（MerchantTradeNo）：
 * MN + 臺灣時間 yyMMddHHmmss（12 碼）+ 6 碼隨機英數 = 20 碼，符合綠界 20 碼英數上限。
 * 隨機碼約 34^6 ≈ 15 億種組合，同一秒內碰撞機率極低；建立訂單時仍會再檢查是否已存在。
 */
export function generateTradeNo(now: Date = new Date()): string {
  const t = taipeiParts(now)
  const bytes = crypto.randomBytes(6)
  let rand = ''
  for (const b of bytes) rand += TRADE_NO_ALPHABET[b % TRADE_NO_ALPHABET.length]
  return `MN${t.year.slice(2)}${t.month}${t.day}${t.hour}${t.minute}${t.second}${rand}`
}

export interface ECPayFormData {
  url: string
  params: Record<string, string>
}

export interface ECPayOrderInput {
  merchantTradeNo: string
  createdAt: Date
  total: number
  lines: { name: string; quantity: number }[]
}

/** 綠界 ItemName 上限 400 字元，超過時截斷 */
function buildItemName(lines: ECPayOrderInput['lines']): string {
  const name = lines.map(l => `${l.name.replace(/#/g, ' ')} x${l.quantity}`).join('#')
  return name.length > 200 ? `${name.slice(0, 197)}...` : name
}

export function buildECPayFormData(order: ECPayOrderInput, baseUrl: string): ECPayFormData {
  const merchantId = process.env.ECPAY_MERCHANT_ID!
  const hashKey = process.env.ECPAY_HASH_KEY!
  const hashIV = process.env.ECPAY_HASH_IV!
  const base = baseUrl.replace(/\/$/, '')

  const params: Record<string, string> = {
    MerchantID:        merchantId,
    MerchantTradeNo:   order.merchantTradeNo,
    MerchantTradeDate: formatTaipei(order.createdAt),
    PaymentType:       'aio',
    TotalAmount:       String(order.total),
    TradeDesc:         '招貓堂商品訂購',
    ItemName:          buildItemName(order.lines),
    ReturnURL:         `${base}/api/ecpay/notify`,   // 綠界伺服器端付款結果通知
    // 瀏覽器付款後以 POST 回到此 route，再 303 轉址到 /thank-you?order=...
    OrderResultURL:    `${base}/api/ecpay/result`,
    ChoosePayment:     'Credit',                      // 第一版只開信用卡
    EncryptType:       '1',
  }

  params.CheckMacValue = createCheckMacValue(params, hashKey, hashIV)

  return { url: ECPAY_CHECKOUT_URL, params }
}
