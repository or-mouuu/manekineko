/**
 * 環境變數檢查。
 * 正式環境（NODE_ENV=production）缺少結帳必要變數時，停用結帳並在日誌明確報錯；
 * 不在建置階段丟出例外（建置時通常沒有正式金鑰）。
 */

const ECPAY_STAGE_MERCHANT_ID = '2000132' // 綠界公開測試商店代號

export interface CheckoutEnvStatus {
  ok: boolean
  problems: string[]
  baseUrl: string | null
}

const isProd = () => process.env.NODE_ENV === 'production'

/** 網站網址：正式環境缺少時回傳 null，不預設為 localhost */
export function getBaseUrl(): string | null {
  const url = process.env.NEXT_PUBLIC_BASE_URL?.trim().replace(/\/$/, '')
  if (url) return url
  return isProd() ? null : 'http://localhost:3000'
}

export function checkCheckoutEnv(): CheckoutEnvStatus {
  const problems: string[] = []
  const baseUrl = getBaseUrl()

  for (const key of ['ECPAY_MERCHANT_ID', 'ECPAY_HASH_KEY', 'ECPAY_HASH_IV']) {
    if (!process.env[key]) problems.push(`缺少 ${key}`)
  }

  if (isProd()) {
    if (!baseUrl) problems.push('缺少 NEXT_PUBLIC_BASE_URL')
    else if (!baseUrl.startsWith('https://') || /localhost|127\.0\.0\.1/.test(baseUrl)) {
      problems.push('NEXT_PUBLIC_BASE_URL 必須是 https 正式網址')
    }
    for (const key of ['NOTION_SECRET', 'NOTION_PRODUCTS_DB_ID', 'NOTION_ORDERS_DB_ID']) {
      if (!process.env[key]) problems.push(`缺少 ${key}`)
    }
    const staging = process.env.ECPAY_USE_STAGING !== 'false'
    if (!staging && process.env.ECPAY_MERCHANT_ID === ECPAY_STAGE_MERCHANT_ID) {
      problems.push('ECPAY_USE_STAGING=false 但仍使用綠界測試商店代號')
    }
    if (!staging && process.env.ECPAY_ALLOW_SIMULATED_PAYMENT === 'true') {
      problems.push('正式綠界環境不可設定 ECPAY_ALLOW_SIMULATED_PAYMENT=true')
    }
  }

  return { ok: problems.length === 0, problems, baseUrl }
}

/** 通知相關設定（缺少時只是略過通知，不影響結帳） */
export function checkNotifyEnv(): string[] {
  const warnings: string[] = []
  if (!process.env.LINE_CHANNEL_ACCESS_TOKEN || !process.env.LINE_OWNER_USER_ID) {
    warnings.push('未設定 LINE 通知（LINE_CHANNEL_ACCESS_TOKEN、LINE_OWNER_USER_ID）')
  }
  if (!process.env.EMAIL_PROVIDER || !process.env.EMAIL_FROM || !process.env.OWNER_EMAIL) {
    warnings.push('未設定 Email 通知（EMAIL_PROVIDER、EMAIL_FROM、OWNER_EMAIL 與服務金鑰）')
  }
  if (!process.env.ADMIN_TOKEN) warnings.push('未設定 ADMIN_TOKEN，通知重送 API 停用')
  return warnings
}

let logged = false
/** 伺服器啟動時記錄一次設定問題（不輸出任何變數值） */
export function logEnvProblems(): void {
  if (logged) return
  logged = true
  const { problems } = checkCheckoutEnv()
  if (problems.length) console.error('[env] 結帳已停用：', problems.join('；'))
  const warnings = checkNotifyEnv()
  if (warnings.length) console.warn('[env]', warnings.join('；'))
}
