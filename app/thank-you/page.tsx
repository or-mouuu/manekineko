import type { Metadata } from 'next'
import Link from 'next/link'
import { getOrderStore, SHIPPING_METHOD_LABEL, type Order } from '@/lib/orders'
import ClearCartOnPaid from '@/components/ClearCartOnPaid'

export const metadata: Metadata = { title: '訂單狀態', robots: { index: false } }
export const dynamic = 'force-dynamic'

interface PageProps {
  searchParams: Promise<{ order?: string }>
}

/**
 * 感謝頁：以訂單編號向訂單儲存查詢付款狀態（以綠界伺服器通知為準），
 * 不採信網址參數中的 RtnCode。只顯示訂單編號、狀態與金額，不顯示收件個資。
 */
async function loadOrder(no: string | undefined): Promise<Order | null> {
  if (!no || !/^[A-Za-z0-9]{1,20}$/.test(no)) return null
  try {
    const store = await getOrderStore()
    return store ? await store.get(no) : null
  } catch (err) {
    console.error('[thank-you] 查詢訂單失敗', err)
    return null
  }
}

const contact = process.env.SHOP_CONTACT_EMAIL || 'or.mouuu@gmail.com'

export default async function ThankYouPage({ searchParams }: PageProps) {
  const { order: no } = await searchParams
  const order = await loadOrder(no)

  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="max-w-md text-center">
        {!order ? (
          <>
            <h1 className="font-serif text-2xl tracking-widest mb-4">查無訂單</h1>
            <p className="text-sm text-charcoal/60 leading-loose mb-10">
              找不到這筆訂單資料。若您已完成付款，請來信 {contact} 並附上訂單編號。
            </p>
          </>
        ) : order.paymentStatus === '已付款' ? (
          <>
            <ClearCartOnPaid />
            <div className="text-4xl mb-6 font-serif text-gold">招</div>
            <h1 className="font-serif text-2xl tracking-widest mb-4">感謝您的訂購</h1>
            <p className="text-sm text-charcoal/60 leading-loose mb-2">
              付款已完成，我們會親手包裝後寄出。
            </p>
            <p className="text-xs text-charcoal/50 mb-1">訂單編號：{order.merchantTradeNo}</p>
            <p className="text-xs text-charcoal/50 mb-1">金額：NT$ {order.total.toLocaleString()}（售價已含運）</p>
            <p className="text-xs text-charcoal/50 mb-8">
              配送方式：{SHIPPING_METHOD_LABEL[order.shipping.method]}
              {order.shipmentStatus === '已出貨' && order.trackingNo ? `｜已出貨，寄件單號 ${order.trackingNo}` : ''}
            </p>
            <p className="text-xs text-charcoal/60 mb-10 leading-loose">
              如有任何問題請來信 {contact}
            </p>
          </>
        ) : order.paymentStatus === '付款失敗' ? (
          <>
            <h1 className="font-serif text-2xl tracking-widest mb-4">付款未完成</h1>
            <p className="text-sm text-charcoal/60 leading-loose mb-2">
              這筆訂單付款失敗，訂單尚未成立。
            </p>
            <p className="text-xs text-charcoal/50 mb-10">訂單編號：{order.merchantTradeNo}</p>
          </>
        ) : (
          <>
            <h1 className="font-serif text-2xl tracking-widest mb-4">付款結果確認中</h1>
            <p className="text-sm text-charcoal/60 leading-loose mb-2">
              我們尚未收到綠界的付款確認，通常會在幾分鐘內更新。
            </p>
            <p className="text-xs text-charcoal/50 mb-6">訂單編號：{order.merchantTradeNo}</p>
            <Link
              href={`/thank-you?order=${order.merchantTradeNo}`}
              className="inline-block mb-10 text-xs underline text-charcoal/70 hover:text-gold"
            >
              重新整理狀態
            </Link>
          </>
        )}

        <div className="flex flex-col gap-3">
          <Link
            href="/shop"
            className="py-3 px-8 bg-ink text-cream text-sm font-serif tracking-widest hover:bg-charcoal transition-colors"
          >
            繼續逛逛
          </Link>
          {order?.paymentStatus === '付款失敗' && (
            <Link
              href="/cart"
              className="py-3 px-8 border border-warm text-charcoal text-sm font-serif tracking-widest hover:border-charcoal transition-colors"
            >
              返回購物車重試
            </Link>
          )}
        </div>
      </div>
    </main>
  )
}
