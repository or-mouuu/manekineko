import type { NotionBlock, RichTextItem } from '@/lib/notion'

// ── Rich text 渲染（支援 bold、italic、code、link）────────────────────────────

function RT({ texts }: { texts: RichTextItem[] }) {
  return (
    <>
      {texts.map((t, i) => {
        const a = t.annotations
        let el: React.ReactNode = t.plain_text

        if (a.code)          el = <code key={i} className="bg-warm px-1.5 py-0.5 rounded text-[0.9em] font-mono text-vermillion">{el}</code>
        else {
          if (a.bold)          el = <strong>{el}</strong>
          if (a.italic)        el = <em>{el}</em>
          if (a.strikethrough) el = <s>{el}</s>
          if (a.underline)     el = <u>{el}</u>
          if (t.href)          el = <a href={t.href} target="_blank" rel="noreferrer" className="text-gold underline hover:text-charcoal transition-colors">{el}</a>
          el = <span key={i}>{el}</span>
        }

        return el
      })}
    </>
  )
}

// ── 清單分組 ──────────────────────────────────────────────────────────────────

type GroupedBlock = NotionBlock | { _listType: 'bullet' | 'number'; items: NotionBlock[] }

function groupBlocks(blocks: NotionBlock[]): GroupedBlock[] {
  const result: GroupedBlock[] = []
  let i = 0

  while (i < blocks.length) {
    const b = blocks[i]

    if (b.type === 'bulleted_list_item' || b.type === 'numbered_list_item') {
      const listType = b.type === 'bulleted_list_item' ? 'bullet' : 'number'
      const items: NotionBlock[] = [b]
      while (i + 1 < blocks.length && blocks[i + 1].type === b.type) {
        i++
        items.push(blocks[i])
      }
      result.push({ _listType: listType, items })
    } else {
      result.push(b)
    }
    i++
  }

  return result
}

// ── 主元件 ───────────────────────────────────────────────────────────────────

export default function NotionBlocks({ blocks }: { blocks: NotionBlock[] }) {
  const grouped = groupBlocks(blocks)

  return (
    <div className="space-y-5 text-sm leading-[2] text-charcoal/80">
      {grouped.map((item, idx) => {
        // 清單群組
        if ('_listType' in item) {
          const Tag = item._listType === 'bullet' ? 'ul' : 'ol'
          return (
            <Tag key={idx} className={`pl-5 space-y-1 ${item._listType === 'number' ? 'list-decimal' : 'list-disc'}`}>
              {item.items.map(b => {
                const texts = b.bulleted_list_item?.rich_text ?? b.numbered_list_item?.rich_text ?? []
                return (
                  <li key={b.id}>
                    <RT texts={texts} />
                  </li>
                )
              })}
            </Tag>
          )
        }

        const b = item as NotionBlock

        switch (b.type) {
          case 'paragraph':
            if (!b.paragraph?.rich_text.length) return <div key={b.id} className="h-4" />
            return <p key={b.id}><RT texts={b.paragraph.rich_text} /></p>

          case 'heading_1':
            return (
              <h2 key={b.id} className="font-serif text-2xl tracking-wider text-ink mt-12 mb-2">
                <RT texts={b.heading_1!.rich_text} />
              </h2>
            )
          case 'heading_2':
            return (
              <h3 key={b.id} className="font-serif text-xl tracking-wider text-ink mt-10 mb-2">
                <RT texts={b.heading_2!.rich_text} />
              </h3>
            )
          case 'heading_3':
            return (
              <h4 key={b.id} className="font-serif text-base tracking-wider text-ink mt-8 mb-1 font-semibold">
                <RT texts={b.heading_3!.rich_text} />
              </h4>
            )

          case 'quote':
            return (
              <blockquote key={b.id} className="border-l-2 border-gold pl-4 text-charcoal/60 italic">
                <RT texts={b.quote!.rich_text} />
              </blockquote>
            )

          case 'callout': {
            const icon = b.callout?.icon?.emoji ?? '💡'
            return (
              <div key={b.id} className="flex gap-3 bg-warm/30 rounded px-4 py-3">
                <span>{icon}</span>
                <span><RT texts={b.callout!.rich_text} /></span>
              </div>
            )
          }

          case 'code':
            return (
              <pre key={b.id} className="bg-ink text-cream rounded p-4 overflow-x-auto text-xs font-mono leading-relaxed">
                <code>{b.code!.rich_text.map(t => t.plain_text).join('')}</code>
              </pre>
            )

          case 'image': {
            const src = b.image?.type === 'external'
              ? b.image.external?.url
              : b.image?.file?.url
            const caption = b.image?.caption ?? []
            if (!src) return null
            return (
              <figure key={b.id} className="my-8">
                {/* 注意：Notion 自托管圖片 URL 會過期，建議在 Notion 中使用外部圖床 URL */}
                <img src={src} alt={caption[0]?.plain_text ?? ''} className="w-full rounded" />
                {caption.length > 0 && (
                  <figcaption className="text-xs text-warm/60 text-center mt-2">
                    <RT texts={caption} />
                  </figcaption>
                )}
              </figure>
            )
          }

          case 'divider':
            return <hr key={b.id} className="border-warm my-8" />

          default:
            return null
        }
      })}
    </div>
  )
}
