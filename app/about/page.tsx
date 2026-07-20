import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: '關於我們',
  description: '招貓堂的故事——如何從一隻招財貓開始，走進昭和時代的溫柔記憶。',
}

export default function AboutPage() {
  return (
    <main className="min-h-screen">
      {/* Hero */}
      <div className="bg-paper border-b border-stone/60 py-20 px-6">
        <div className="max-w-2xl mx-auto text-center">
          <p className="text-xs tracking-widest text-charcoal/50 mb-4">ABOUT</p>
          <h1 className="font-serif text-4xl md:text-5xl tracking-widest mb-6">招貓堂について</h1>
          <p className="text-sm text-charcoal/60 tracking-wider leading-loose">
            招財貓と日本の古道具
          </p>
        </div>
      </div>

      {/* Story */}
      <section className="max-w-2xl mx-auto px-6 py-20">
        <div className="space-y-10 text-sm leading-[2] text-charcoal/80">
          <div>
            <h2 className="font-serif text-xl tracking-widest text-ink mb-5">はじまりの話</h2>
            <p>
              招貓堂從一隻頻率對了的招財貓開始。
            </p>
            <p className="mt-4">
              最初在日本的骨董市集裡，偶然看見一隻神情老實、手繪粗糙卻莫名令人心動的昭和招財貓，從那一刻起，就再也停不下來。不是因為「招財」這回事，而是因為那種被時光慢慢磨圓的手感，和某種人在製作它時留下的溫度。
            </p>
          </div>

          <div>
            <h2 className="font-serif text-xl tracking-widest text-ink mb-5">蒐羅的邏輯</h2>
            <p>
              招貓堂的選品沒有嚴格的規則，但有自己的頻率：手繪而非機印、老件而非復刻、有故事而非純裝飾。
            </p>
            <p className="mt-4">
              招財貓的部分，我們特別偏愛造型奇特的款式——土下座貓、拜託貓、躺姿招手貓……這些在主流市場上不容易見到，卻最能說明昭和日本那種把幽默與祝福藏在一起的審美觀。
            </p>
            <p className="mt-4">
              古道具・雜貨的部分，則是跟著喜歡走：Fire King 的乳白玻璃、昭和企業贈品杯、有田燒的薄胎豆皿。每一件都是某個日常時刻的遺物，放在現在的生活裡，卻有種對話感。
            </p>
          </div>

          <div>
            <h2 className="font-serif text-xl tracking-widest text-ink mb-5">老件について</h2>
            <p>
              我們販售的所有商品均為日本原件老物，非全新製品，也非仿古復刻。
            </p>
            <p className="mt-4">
              老件有老件的痕跡：釉面可能有細微裂紋，底部可能有窯燒痕，顏色可能比照片稍淡或稍深。這不是瑕疵，是時間的刻印，也是我們選品的理由。每一件入庫都會仔細檢查，將狀態如實呈現在商品說明中。
            </p>
          </div>
        </div>

        <div className="mt-16 pt-10 border-t border-warm flex flex-col sm:flex-row gap-4">
          <Link
            href="/shop"
            className="flex-1 py-4 bg-ink text-cream text-sm font-serif tracking-widest text-center hover:bg-charcoal transition-colors"
          >
            瀏覽商品
          </Link>
          <Link
            href="/shopping-guide"
            className="flex-1 py-4 border border-warm text-charcoal text-sm font-serif tracking-widest text-center hover:border-charcoal transition-colors"
          >
            購物須知
          </Link>
        </div>
      </section>
    </main>
  )
}
