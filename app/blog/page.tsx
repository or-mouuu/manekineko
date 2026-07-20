import type { Metadata } from 'next'
import Link from 'next/link'
import { fetchBlogPosts } from '@/lib/content'
import Reveal from '@/components/Reveal'

export const revalidate = 120   // 部落格更新後 2 分鐘內生效

export const metadata: Metadata = {
  title: '部落格',
  description: '招財貓收藏知識、昭和骨董文化、日本古道具入門指南。',
}

export default async function BlogPage() {
  const posts = await fetchBlogPosts()

  return (
    <main className="min-h-screen">
      {/* Hero */}
      <div className="bg-paper border-b border-stone/60 py-12 px-6">
        <div className="max-w-6xl mx-auto">
          <p className="text-xs tracking-widest text-charcoal/50 mb-2">BLOG</p>
          <h1 className="font-serif text-3xl md:text-4xl tracking-widest">部落格</h1>
        </div>
      </div>

      {/* Posts */}
      <div className="max-w-4xl mx-auto px-6 py-16">
        {posts.length === 0 ? (
          <p className="text-center text-charcoal/50 py-24 tracking-widest">近期文章籌備中</p>
        ) : (
          <div className="divide-y divide-stone/60">
            {posts.map((post, i) => (
              <Reveal key={post.id} delay={Math.min(i, 6) * 70}>
              <article className="py-10 group">
                <Link href={`/blog/${post.slug}`}>
                  <div className="flex items-center gap-3 mb-3">
                    <span className="text-xs text-charcoal/50 tracking-wider">{post.category}</span>
                    {post.publishedAt && (
                      <>
                        <span className="text-stone">·</span>
                        <time className="text-xs text-charcoal/40" dateTime={post.publishedAt}>
                          {new Date(post.publishedAt).toLocaleDateString('zh-TW', {
                            year: 'numeric', month: 'long', day: 'numeric',
                          })}
                        </time>
                      </>
                    )}
                  </div>
                  <h2 className="font-serif text-xl md:text-2xl tracking-wider leading-snug mb-3 group-hover:text-gold transition-colors">
                    {post.title}
                  </h2>
                  <p className="text-sm text-charcoal/60 leading-loose line-clamp-2">
                    {post.excerpt}
                  </p>
                  <span className="mt-4 inline-block text-xs tracking-widest text-gold border-b border-gold/40 pb-0.5 group-hover:border-gold transition-colors">
                    閱讀全文
                  </span>
                </Link>
              </article>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
