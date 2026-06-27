import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { MOCK_BLOG_POSTS } from '@/lib/mock-data'

interface PageProps {
  params: Promise<{ slug: string }>
}

export async function generateStaticParams() {
  return MOCK_BLOG_POSTS.map(p => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const post = MOCK_BLOG_POSTS.find(p => p.slug === slug)
  if (!post) return {}
  return { title: post.title, description: post.excerpt }
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params
  const post = MOCK_BLOG_POSTS.find(p => p.slug === slug)
  if (!post) notFound()

  return (
    <main className="min-h-screen">
      <div className="max-w-2xl mx-auto px-6 py-16">
        {/* Breadcrumb */}
        <div className="text-xs text-warm/50 flex gap-2 items-center mb-12">
          <Link href="/blog" className="hover:text-charcoal transition-colors">部落格</Link>
          <span>›</span>
          <span>{post.category}</span>
        </div>

        {/* Header */}
        <header className="mb-12">
          <div className="flex items-center gap-3 mb-4">
            <span className="text-xs text-warm/60 tracking-wider">{post.category}</span>
            <span className="text-warm/30">·</span>
            <time className="text-xs text-warm/40" dateTime={post.publishedAt}>
              {new Date(post.publishedAt).toLocaleDateString('zh-TW', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </time>
          </div>
          <h1 className="font-serif text-3xl leading-snug tracking-wider">{post.title}</h1>
        </header>

        {/* Body placeholder */}
        <div className="prose text-sm leading-[2.2] text-charcoal/80 space-y-6">
          <p className="text-base leading-loose text-charcoal/60 border-l-2 border-gold pl-4 italic">
            {post.excerpt}
          </p>
          <p className="bg-warm/20 rounded px-4 py-3 text-xs text-warm/60 tracking-wide">
            ✍ 文章內容撰寫中，敬請期待。
          </p>
        </div>

        <div className="mt-16 pt-8 border-t border-warm">
          <Link href="/blog" className="text-sm text-gold tracking-widest hover:underline">
            ← 返回部落格
          </Link>
        </div>
      </div>
    </main>
  )
}
