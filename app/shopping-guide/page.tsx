import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: '購物須知',
  description: '招貓堂購物流程、退換貨政策、老件說明與配送資訊。',
}

const SECTIONS = [
  {
    title: '關於老件商品',
    items: [
      '本店所有商品均為日本原件老物，非全新、非仿古復刻品。',
      '老件可能存在年代使用痕跡，如釉面細紋、底部窯燒痕、輕微色差等，均屬正常，不影響展示與使用功能。',
      '所有商品入庫均逐件確認狀態，並於商品說明中如實描述。若有特殊瑕疵將另行標註。',
      '手繪或手工製作商品（標有「拙」款者）的線條、色彩可能略有差異，此為工藝特徵，非缺陷。',
    ],
  },
  {
    title: '訂購與付款',
    items: [
      '目前支援線上刷卡（Visa / Mastercard / JCB）、ATM 轉帳及超商代碼繳費。',
      '請於下訂後 3 個工作天內完成付款，逾時訂單將自動取消。',
      'LINE Pay、Apple Pay 等行動支付即將開放，敬請期待。',
      '老件商品數量稀少，部分為唯一件，下訂後請盡速完成付款以確保商品保留。',
    ],
  },
  {
    title: '配送方式',
    items: [
      '使用黑貓宅急便或郵政便捷服務寄送，均提供貨況追蹤。',
      '商品於確認付款後 2–3 個工作天內出貨。',
      '台灣本島運費 NT$100，單筆訂單滿 NT$2,000 免運費。',
      '玻璃器皿、陶瓷品均以多層氣泡袋及紙箱穩固包裝，請放心。',
      '目前僅接受台灣地區配送，海外訂購請先來信洽詢。',
    ],
  },
  {
    title: '退換貨政策',
    items: [
      '因商品為日本老件，接受到貨 7 天內的退貨申請（商品未使用、未損壞）。',
      '商品說明中已標示的老件痕跡、色差不在退換貨受理範圍內。',
      '退換貨運費由買方負擔，商品確認後將於 5–7 個工作天退款。',
      '如有任何疑問，請先拍照或攝影後再與我們聯絡，謝謝。',
    ],
  },
  {
    title: '聯絡我們',
    items: [
      '客服信箱：or.mouuu@gmail.com',
      '客服時間：週一至週五 10:00–18:00（例假日除外）',
      '回覆時間約 1–2 個工作天，急件請於信件主旨標明「急件」。',
    ],
  },
]

export default function ShoppingGuidePage() {
  return (
    <main className="min-h-screen">
      {/* Hero */}
      <div className="bg-paper border-b border-stone/60 py-12 px-6">
        <div className="max-w-2xl mx-auto">
          <p className="text-xs tracking-widest text-charcoal/50 mb-2">GUIDE</p>
          <h1 className="font-serif text-3xl md:text-4xl tracking-widest">購物須知</h1>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-2xl mx-auto px-6 py-16 space-y-14">
        {SECTIONS.map(({ title, items }) => (
          <section key={title}>
            <h2 className="font-serif text-lg tracking-widest mb-5 pb-3 border-b border-warm">
              {title}
            </h2>
            <ul className="space-y-3">
              {items.map((item, i) => (
                <li key={i} className="flex gap-3 text-sm leading-loose text-charcoal/80">
                  <span className="text-gold shrink-0 mt-1">・</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <div className="pt-6 border-t border-warm">
          <Link
            href="/shop"
            className="inline-block py-3 px-8 bg-ink text-cream text-sm font-serif tracking-widest hover:bg-charcoal transition-colors"
          >
            回到商店
          </Link>
        </div>
      </div>
    </main>
  )
}
