import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: '訂購完成' }

interface PageProps {
  searchParams: Promise<{ RtnCode?: string; RtnMsg?: string; MerchantTradeNo?: string }>
}

export default async function ThankYouPage({ searchParams }: PageProps) {
  const { RtnCode, MerchantTradeNo } = await searchParams
  const success = RtnCode === '1' || RtnCode === undefined

  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="max-w-md text-center">
        {success ? (
          <>
            <div className="text-4xl mb-6 font-serif text-gold">招</div>
            <h1 className="font-serif text-2xl tracking-widest mb-4">感謝您的訂購</h1>
            <p className="text-sm text-charcoal/60 leading-loose mb-2">
              付款已完成，我們將盡快為您備貨出貨。
            </p>
            {MerchantTradeNo && (
              <p className="text-xs text-charcoal/50 mb-8">
                訂單編號：{MerchantTradeNo}
              </p>
            )}
            <p className="text-xs text-charcoal/60 mb-10 leading-loose">
              出貨通知將寄至您的電子信箱。<br />
              如有任何問題請來信 or.mouuu@gmail.com
            </p>
          </>
        ) : (
          <>
            <h1 className="font-serif text-2xl tracking-widest mb-4">付款未完成</h1>
            <p className="text-sm text-charcoal/60 leading-loose mb-10">
              您的付款流程未完成，訂單尚未成立。<br />
              如有疑問請來信聯絡我們。
            </p>
          </>
        )}

        <div className="flex flex-col gap-3">
          <Link
            href="/shop"
            className="py-3 px-8 bg-ink text-cream text-sm font-serif tracking-widest hover:bg-charcoal transition-colors"
          >
            繼續逛逛
          </Link>
          {!success && (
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
