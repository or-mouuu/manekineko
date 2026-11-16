import crypto from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { notifyOrderPaid } from '@/lib/notify'

/**
 * 重送某筆已付款訂單的通知（只重送尚未成功的通道）。
 * 驗證：Authorization: Bearer <ADMIN_TOKEN>；未設定 ADMIN_TOKEN 時一律拒絕。
 *
 * 範例：curl -X POST -H "Authorization: Bearer $ADMIN_TOKEN" https://<網域>/api/admin/orders/<訂單編號>/notify
 */
export const dynamic = 'force-dynamic'

function authorized(req: NextRequest): boolean {
  const token = process.env.ADMIN_TOKEN
  if (!token || token.length < 16) return false
  const header = req.headers.get('authorization') ?? ''
  const given = header.startsWith('Bearer ') ? header.slice(7) : ''
  const a = crypto.createHash('sha256').update(given).digest()
  const b = crypto.createHash('sha256').update(token).digest()
  return crypto.timingSafeEqual(a, b)
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ no: string }> }) {
  if (!authorized(req)) {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 })
  }
  const { no } = await params
  if (!/^[A-Za-z0-9]{1,20}$/.test(no)) {
    return NextResponse.json({ ok: false, error: '訂單編號格式錯誤' }, { status: 400 })
  }
  const summary = await notifyOrderPaid(no)
  if (!summary) {
    return NextResponse.json({ ok: false, error: '找不到已付款的訂單，或訂單儲存未設定' }, { status: 404 })
  }
  return NextResponse.json({ ok: summary.errors.length === 0, ...summary })
}
