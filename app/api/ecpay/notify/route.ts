import { NextRequest, NextResponse } from 'next/server'
import { verifyCheckMacValue } from '@/lib/ecpay'

// ECPay 非同步通知：付款完成後由 ECPay 伺服器 POST 到這裡
// 必須回傳純文字 "1|OK"，否則 ECPay 會持續重試
export async function POST(req: NextRequest) {
  const body = await req.text()
  const params = Object.fromEntries(new URLSearchParams(body)) as Record<string, string>

  const { CheckMacValue, ...rest } = params

  if (!verifyCheckMacValue(rest, CheckMacValue)) {
    console.error('[ECPay notify] CheckMacValue 驗證失敗', params)
    return new NextResponse('0|ErrorMessage', { status: 200 })
  }

  const { RtnCode, MerchantTradeNo, TradeNo, TradeAmt, PaymentType } = params

  if (RtnCode === '1') {
    // 付款成功
    // TODO: 將訂單寫入資料庫（日後串接後端時在此處理）
    console.log('[ECPay notify] 付款成功', { MerchantTradeNo, TradeNo, TradeAmt, PaymentType })
  } else {
    console.log('[ECPay notify] 付款未成功', { RtnCode, MerchantTradeNo })
  }

  // ECPay 要求固定回傳此字串
  return new NextResponse('1|OK', { status: 200 })
}
