import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { MOCK_PRODUCTS, getProductById, getRelatedProducts } from '@/lib/mock-data'
import { getProductImages, getFirstProductImage } from '@/lib/images'
import ProductCard from '@/components/ProductCard'
import ProductGallery from '@/components/ProductGallery'

interface PageProps {
  params: Promise<{ id: string }>
}

export async function generateStaticParams() {
  return MOCK_PRODUCTS.map(p => ({ id: p.id }))
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params
  const product = getProductById(id)
  if (!product) return {}
  return {
    title: product.name,
    description: product.description,
  }
}

export default async function ProductPage({ params }: PageProps) {
  const { id } = await params
  const product = getProductById(id)
  if (!product) notFound()

  const images = getProductImages(product.imageFolder, 'lg')
  const related = getRelatedProducts(product, 4)

  return (
    <main className="min-h-screen">
      {/* Breadcrumb */}
      <div className="max-w-6xl mx-auto px-6 py-4 text-xs text-warm/60 flex gap-2 items-center">
        <Link href="/shop" className="hover:text-charcoal transition-colors">線上商店</Link>
        <span>›</span>
        <span className="text-charcoal">{product.name}</span>
      </div>

      {/* Product detail */}
      <div className="max-w-6xl mx-auto px-6 pb-16 grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-20">
        {/* Gallery */}
        <ProductGallery images={images} productName={product.name} />

        {/* Info */}
        <div className="md:pt-4">
          {/* Category tag */}
          <Link
            href={`/shop?cat=${encodeURIComponent(product.category)}`}
            className="text-xs tracking-widest text-warm/60 hover:text-gold transition-colors mb-3 block"
          >
            {product.category}
          </Link>

          <h1 className="font-serif text-2xl md:text-3xl leading-snug tracking-wider mb-6">
            {product.name}
          </h1>

          {/* Price */}
          <div className="mb-6">
            {product.salePrice ? (
              <div className="flex items-baseline gap-3">
                <span className="text-2xl text-vermillion">NT$ {product.salePrice.toLocaleString()}</span>
                <span className="text-sm text-warm line-through">NT$ {product.price.toLocaleString()}</span>
              </div>
            ) : (
              <span className="text-2xl text-charcoal">NT$ {product.price.toLocaleString()}</span>
            )}
          </div>

          {/* Stock */}
          {product.stock === 'out' ? (
            <div className="mb-6 px-4 py-3 bg-warm/30 text-charcoal/60 text-sm tracking-wider text-center">
              此商品已售完
            </div>
          ) : (
            <button
              disabled
              className="w-full mb-6 py-4 bg-ink text-cream font-serif tracking-widest text-sm hover:bg-charcoal transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {product.stock === 'limited' ? '加入購物車（數量有限）' : '加入購物車'}
            </button>
          )}

          {product.stock === 'out' && (
            <p className="text-xs text-warm/60 text-center mb-6 tracking-wide">
              如有補貨需求歡迎來信詢問
            </p>
          )}

          {/* Specs */}
          <dl className="border-t border-warm pt-6 space-y-3 text-sm">
            <div className="flex gap-4">
              <dt className="text-warm/60 w-16 shrink-0">材質</dt>
              <dd className="text-charcoal">{product.material}</dd>
            </div>
            <div className="flex gap-4">
              <dt className="text-warm/60 w-16 shrink-0">尺寸</dt>
              <dd className="text-charcoal">{product.size}</dd>
            </div>
            <div className="flex gap-4">
              <dt className="text-warm/60 w-16 shrink-0">商品 ID</dt>
              <dd className="text-charcoal/60">{product.id}</dd>
            </div>
          </dl>

          {/* Description */}
          <div className="border-t border-warm mt-6 pt-6">
            <p className="text-sm leading-loose text-charcoal/80">{product.description}</p>
          </div>

          {/* Notes */}
          <div className="mt-8 p-4 bg-warm/20 text-xs text-charcoal/60 leading-loose space-y-1">
            <p>・ 所有商品均為日本老件，非全新製品，請確認接受後再下單。</p>
            <p>・ 手工或手繪商品可能有細微差異，屬正常特徵。</p>
            <p>・ 購買前請詳閱
              <Link href="/shopping-guide" className="underline hover:text-gold transition-colors">
                購物須知
              </Link>。
            </p>
          </div>
        </div>
      </div>

      {/* Related products */}
      {related.length > 0 && (
        <section className="border-t border-warm bg-paper">
          <div className="max-w-6xl mx-auto px-6 py-16">
            <h2 className="font-serif text-xl tracking-widest mb-10 text-center">同系列商品</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-10">
              {related.map(p => (
                <ProductCard
                  key={p.id}
                  product={p}
                  image={getFirstProductImage(p.imageFolder, 'sm')}
                />
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  )
}
