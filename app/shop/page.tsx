import type { Metadata } from 'next'
import ProductCard from '@/components/ProductCard'
import { fetchCatalog } from '@/lib/content'
import { getProductFirstImage } from '@/lib/images'
import type { Category } from '@/lib/types'
import Reveal from '@/components/Reveal'

export const revalidate = 60   // Notion 更新後最多 60 秒生效

export const metadata: Metadata = {
  title: '線上商店',
  description: '招財貓、昭和骨董器物與手工製品，每一件都是時間留下的禮物。',
}

const CATEGORIES = [
  { value: '',           label: '全部' },
  { value: '招財貓',     label: '招財貓' },
  { value: '古道具・雜貨', label: '古道具・雜貨' },
]

interface PageProps {
  searchParams: Promise<{ cat?: string }>
}

export default async function ShopPage({ searchParams }: PageProps) {
  const { cat } = await searchParams
  const catalog = await fetchCatalog()
  const products = cat
    ? catalog.products.filter(p => p.category === (cat as Category))
    : catalog.products

  return (
    <main className="min-h-screen">
      {/* Hero bar */}
      <div className="bg-paper border-b border-stone/60 py-12 px-6">
        <div className="max-w-6xl mx-auto">
          <p className="text-xs tracking-widest text-charcoal/50 mb-2">SHOP</p>
          <h1 className="font-serif text-3xl md:text-4xl tracking-widest">線上商店</h1>
        </div>
      </div>

      {/* Filter */}
      <div className="border-b border-warm sticky top-16 bg-cream z-10">
        <div className="max-w-6xl mx-auto px-6 flex gap-1 overflow-x-auto py-3">
          {CATEGORIES.map(({ value, label }) => {
            const isActive = (cat ?? '') === value
            return (
              <a
                key={value}
                href={value ? `/shop?cat=${encodeURIComponent(value)}` : '/shop'}
                className={`whitespace-nowrap px-4 py-1.5 text-xs tracking-widest rounded-full border transition-colors ${
                  isActive
                    ? 'bg-ink text-cream border-ink'
                    : 'text-charcoal border-warm hover:border-charcoal'
                }`}
              >
                {label}
              </a>
            )
          })}
          <span className="ml-auto self-center text-xs text-charcoal/50 whitespace-nowrap">
            共 {products.length} 件
          </span>
        </div>
      </div>

      {/* Grid */}
      <div className="max-w-6xl mx-auto px-6 py-12">
        {catalog.status === 'demo' && (
          <p className="mb-8 p-3 bg-warm/30 text-xs text-charcoal/70 text-center tracking-wide">
            目前顯示的是示範商品資料（尚未連接 Notion），僅供開發預覽。
          </p>
        )}
        {catalog.status === 'unavailable' ? (
          <div className="text-center py-24">
            <p className="font-serif text-xl tracking-widest mb-3">暫停販售</p>
            <p className="text-sm text-charcoal/60">商品資料暫時無法讀取，請稍後再來看看。</p>
          </div>
        ) : products.length === 0 ? (
          <p className="text-center text-charcoal/50 py-24 tracking-widest">目前沒有商品</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-12">
            {products.map((product, i) => (
              <Reveal key={product.id} delay={Math.min(i, 7) * 70}>
                <ProductCard
                  product={product}
                  image={getProductFirstImage(product, 'sm')}
                />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
