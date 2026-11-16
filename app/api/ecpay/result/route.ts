import { NextRequest, NextResponse } from 'next/server'

/**
 * 綠界 OrderResultURL：付款完成後由「顧客瀏覽器」POST 到這裡。
 * 這裡不處理付款結果（以 ReturnURL 伺服器通知為準），只取出訂單編號後
 * 303 轉址到 /thank-you?order=...，由感謝頁向訂單儲存查詢實際付款狀態。
 */
export async function POST(req: NextRequest) {
  let no = ''
  try {
    const form = await req.formData()
    no = String(form.get('MerchantTradeNo') ?? '')
  } catch {
    // 表單解析失敗時仍轉到感謝頁（顯示查無訂單）
  }
  const safe = /^[A-Za-z0-9]{1,20}$/.test(no) ? no : ''
  const url = new URL(safe ? `/thank-you?order=${safe}` : '/thank-you', req.url)
  return NextResponse.redirect(url, 303)
}
