import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { fetchAllBlogSlugs, fetchBlogPost, fetchBlogContent } from '@/lib/content'
import NotionBlocks from '@/components/NotionBlocks'

export const revalidate = 120

interface PageProps {
  params: Promise<{ slug: string }>
}

export async function generateStaticParams() {
  const slugs = await fetchAllBlogSlugs()
  return slugs.map(slug => ({ slug }))
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const post = await fetchBlogPost(slug)
  if (!post) return {}
  return { title: post.title, description: post.excerpt }
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params
  const post = await fetchBlogPost(slug)
  if (!post) notFound()

  const blocks = await fetchBlogContent(post)

  return (
    <main className="min-h-screen">
      <div className="max-w-2xl mx-auto px-6 py-16">
        {/* Breadcrumb */}
        <div className="text-xs text-charcoal/50 flex gap-2 items-center mb-12">
          <Link href="/blog" className="hover:text-charcoal transition-colors">部落格</Link>
          <span>›</span>
          <span>{post.category}</span>
        </div>

        {/* Header */}
        <header className="mb-12">
          <div className="flex items-center gap-3 mb-4">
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
          <h1 className="font-serif text-3xl leading-snug tracking-wider">{post.title}</h1>
          {post.excerpt && (
            <p className="mt-4 text-sm leading-loose text-charcoal/60 border-l-2 border-gold pl-4 italic">
              {post.excerpt}
            </p>
          )}
        </header>

        {/* Content：有 Notion block 就渲染，沒有顯示佔位符 */}
        {blocks && blocks.length > 0 ? (
          <NotionBlocks blocks={blocks} />
        ) : (
          <p className="bg-warm/20 rounded px-4 py-3 text-xs text-charcoal/50 tracking-wide">
            ✍ 文章內容撰寫中——請在 Notion 中編輯此文章並勾選「發布」後即可顯示。
          </p>
        )}

        <div className="mt-16 pt-8 border-t border-warm">
          <Link href="/blog" className="text-sm text-gold tracking-widest hover:underline">
            ← 返回部落格
          </Link>
        </div>
      </div>
    </main>
  )
}
