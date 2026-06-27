import type { Metadata } from 'next'
import ProductCard from '@/components/ProductCard'
import { MOCK_PRODUCTS } from '@/lib/mock-data'
import { getFirstProductImage } from '@/lib/images'
import type { Category } from '@/lib/types'

export const metadata: Metadata = {
  title: '線上商店',
  description: '招財貓、昭和骨董器物與手工製品，每一件都是時間留下的禮物。',
}

const CATEGORIES: { value: string; label: string }[] = [
  { value: '', label: '全部' },
  { value: '招財貓', label: '招財貓' },
  { value: '古道具・雜貨', label: '古道具・雜貨' },
]

interface PageProps {
  searchParams: Promise<{ cat?: string }>
}

export default async function ShopPage({ searchParams }: PageProps) {
  const { cat } = await searchParams

  const products = cat
    ? MOCK_PRODUCTS.filter(p => p.category === (cat as Category))
    : MOCK_PRODUCTS

  return (
    <main className="min-h-screen">
      {/* Hero bar */}
      <div className="bg-ink text-cream py-12 px-6">
        <div className="max-w-6xl mx-auto">
          <p className="text-xs tracking-widest text-warm/50 mb-2">SHOP</p>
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
          <span className="ml-auto self-center text-xs text-warm whitespace-nowrap">
            共 {products.length} 件
          </span>
        </div>
      </div>

      {/* Grid */}
      <div className="max-w-6xl mx-auto px-6 py-12">
        {products.length === 0 ? (
          <p className="text-center text-warm py-24 tracking-widest">目前沒有商品</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-12">
            {products.map(product => (
              <ProductCard
                key={product.id}
                product={product}
                image={getFirstProductImage(product.imageFolder, 'sm')}
              />
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
