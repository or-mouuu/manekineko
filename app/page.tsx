export default function HomePage() {
  return (
    <main>
      {/* Hero */}
      <section className="min-h-screen flex flex-col items-center justify-center bg-ink text-cream px-6 text-center">
        <p className="text-sm tracking-widest text-gold mb-4">招財貓と日本の古道具</p>
        <h1 className="font-serif text-5xl md:text-7xl font-semibold mb-6">招貓堂</h1>
        <p className="text-warm text-lg max-w-md leading-relaxed">
          精選招財貓、昭和骨董器物與手工製品，每一件都是時間留下的禮物。
        </p>
        <a
          href="/shop"
          className="mt-10 px-8 py-3 border border-gold text-gold hover:bg-gold hover:text-ink transition-colors text-sm tracking-wider"
        >
          瀏覽商品
        </a>
      </section>

      {/* About teaser */}
      <section className="py-24 px-6 max-w-2xl mx-auto text-center">
        <h2 className="font-serif text-2xl mb-6 text-charcoal">關於招貓堂</h2>
        <p className="text-charcoal leading-relaxed">
          我們在日本各地的古物市場、窯場與家傳老店之間穿梭，尋找那些承載著昭和記憶、職人技藝，以及溫柔好意的器物。招貓堂不只是一家店，是一份對「美好物件應該流傳下去」的堅持。
        </p>
      </section>
    </main>
  )
}
