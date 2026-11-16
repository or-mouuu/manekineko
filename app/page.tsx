import Link from 'next/link'
import { fetchProducts } from '@/lib/content'
import { getProductFirstImage } from '@/lib/images'
import ProductCard from '@/components/ProductCard'
import Reveal from '@/components/Reveal'

export const revalidate = 60   // 與商店頁一致，從 Notion 讀取商品

export default async function HomePage() {
  const featured = (await fetchProducts()).slice(0, 4)

  return (
    <>
      {/* Hero */}
      <section className="min-h-[78vh] bg-cream flex flex-col items-center justify-center text-ink px-6 relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-60 pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(circle at 50% 42%, #f4ede0 0%, transparent 62%)' }}
        />
        <Reveal className="relative text-center max-w-2xl">
          <p className="text-xs tracking-[0.4em] text-charcoal/50 mb-6">招財貓と日本の古道具</p>
          <h1 className="font-serif text-5xl md:text-7xl tracking-[0.2em] mb-3 text-ink">
            招貓堂
          </h1>
          <div className="w-12 h-px bg-gold mx-auto my-8" />
          <p className="text-sm text-charcoal/60 tracking-wider leading-loose mb-12 max-w-md mx-auto">
            蒐羅昭和時代的溫柔記憶。<br />
            每一件都是獨一無二的原件。
          </p>
          <Link
            href="/shop"
            className="inline-block border border-ink/70 text-ink text-xs tracking-[0.3em] px-10 py-4 hover:bg-ink hover:text-cream transition-colors ease-soft duration-300"
          >
            瀏覽商品
          </Link>
        </Reveal>
      </section>

      {/* Featured products */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <div className="flex items-baseline justify-between mb-10">
          <h2 className="font-serif text-xl tracking-widest">精選商品</h2>
          <Link href="/shop" className="text-xs text-gold tracking-widest hover:underline">
            查看全部 →
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
          {featured.map((product, i) => (
            <Reveal key={product.id} delay={i * 90}>
              <ProductCard
                product={product}
                image={getProductFirstImage(product, 'sm')}
              />
            </Reveal>
          ))}
        </div>
      </section>

      {/* Category split */}
      <section className="grid md:grid-cols-2 border-y border-stone/60">
        <Link
          href="/shop?cat=%E6%8B%9B%E8%B2%A1%E8%B2%93"
          className="group relative overflow-hidden bg-paper min-h-64 flex items-end p-10 md:border-r border-stone/60"
        >
          <div className="relative z-10">
            <p className="text-xs tracking-widest text-charcoal/50 mb-2">LUCKY CATS</p>
            <p className="font-serif text-2xl md:text-3xl text-ink tracking-wider group-hover:text-gold transition-colors ease-soft">
              招財貓
            </p>
          </div>
          <div className="absolute bottom-4 right-6 text-stone/50 font-serif text-8xl pointer-events-none select-none transition-transform duration-500 ease-soft group-hover:-translate-y-1">
            招
          </div>
        </Link>
        <Link
          href="/shop?cat=%E5%8F%A4%E9%81%93%E5%85%B7%E3%83%BB%E9%9B%9C%E8%B2%A8"
          className="group relative overflow-hidden bg-mist min-h-64 flex items-end p-10"
        >
          <div className="relative z-10">
            <p className="text-xs tracking-widest text-charcoal/50 mb-2">ANTIQUES</p>
            <p className="font-serif text-2xl md:text-3xl text-ink tracking-wider group-hover:text-gold transition-colors ease-soft">
              古道具・雜貨
            </p>
          </div>
          <div className="absolute bottom-4 right-6 text-stone/40 font-serif text-8xl pointer-events-none select-none transition-transform duration-500 ease-soft group-hover:-translate-y-1">
            古
          </div>
        </Link>
      </section>

      {/* About strip */}
      <section className="bg-paper">
        <Reveal as="div" className="max-w-2xl mx-auto px-6 py-20 text-center">
          <p className="text-xs tracking-widest text-charcoal/50 mb-6">ABOUT</p>
          <p className="font-serif text-xl md:text-2xl text-ink tracking-wider leading-loose mb-6">
            昭和の温度を、<br className="md:hidden" />台灣の日常に。
          </p>
          <p className="text-sm text-charcoal/60 leading-loose mb-8 max-w-sm mx-auto">
            招貓堂從一隻神情老實的昭和招財貓開始，蒐羅那些被時光慢慢磨圓、仍散發溫度的器物。
          </p>
          <Link
            href="/about"
            className="text-xs tracking-widest text-gold border-b border-gold/40 pb-0.5 hover:border-gold transition-colors"
          >
            閱讀我們的故事
          </Link>
        </Reveal>
      </section>
    </>
  )
}
