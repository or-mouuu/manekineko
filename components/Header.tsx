'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCart } from './CartProvider'

const NAV_LINKS = [
  { href: '/shop', label: '線上商店' },
  { href: '/blog', label: '部落格' },
  { href: '/shopping-guide', label: '購物須知' },
  { href: '/about', label: '關於我們' },
]

function CartIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M1 1h2l2.4 9h9.1l2-7H5.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="8" cy="18" r="1" fill="currentColor" stroke="none" />
      <circle cx="14" cy="18" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

function CartBadge({ count }: { count: number }) {
  if (count <= 0) return null
  return (
    <span
      key={count}   // 數量變動時重掛，觸發彈跳
      className="absolute -top-1.5 -right-2 bg-gold text-cream text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center animate-badge-pop"
    >
      {count > 9 ? '9+' : count}
    </span>
  )
}

export default function Header() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const pathname = usePathname()
  const { totalCount } = useCart()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 backdrop-blur transition-all ease-soft duration-300 ${
        scrolled
          ? 'bg-cream/95 border-b border-stone/60 shadow-sm'
          : 'bg-cream/80 border-b border-stone/40'
      }`}
    >
      <nav className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link
          href="/"
          className="font-serif text-xl text-ink tracking-widest hover:text-gold transition-colors ease-soft"
        >
          招貓堂
        </Link>

        {/* Desktop */}
        <div className="hidden md:flex items-center gap-8">
          {NAV_LINKS.map(({ href, label }) => {
            const active = pathname.startsWith(href)
            return (
              <Link
                key={href}
                href={href}
                className={`group relative text-sm tracking-widest transition-colors ease-soft ${
                  active ? 'text-ink' : 'text-charcoal/70 hover:text-ink'
                }`}
              >
                {label}
                <span
                  className={`absolute -bottom-1 left-0 h-px w-full bg-gold origin-left transition-transform duration-300 ease-soft ${
                    active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                  }`}
                />
              </Link>
            )
          })}

          <Link href="/cart" className="relative text-charcoal/70 hover:text-ink transition-colors ease-soft">
            <CartIcon />
            <CartBadge count={totalCount} />
          </Link>
        </div>

        {/* Mobile right: cart + hamburger */}
        <div className="md:hidden flex items-center gap-4">
          <Link href="/cart" className="relative text-charcoal/80">
            <CartIcon />
            <CartBadge count={totalCount} />
          </Link>

          <button onClick={() => setOpen(!open)} aria-label="選單" aria-expanded={open} className="text-ink p-1">
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
              {open ? (
                <>
                  <line x1="3" y1="3" x2="19" y2="19" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  <line x1="19" y1="3" x2="3" y2="19" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </>
              ) : (
                <>
                  <line x1="3" y1="6" x2="19" y2="6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  <line x1="3" y1="11" x2="19" y2="11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  <line x1="3" y1="16" x2="19" y2="16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </>
              )}
            </svg>
          </button>
        </div>
      </nav>

      {/* Mobile menu：常駐掛載，用 grid-rows 展開做滑降 */}
      <div
        className={`md:hidden grid transition-all duration-300 ease-soft ${
          open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="bg-cream/95 border-t border-stone/50 px-6 py-6 flex flex-col gap-6">
            {NAV_LINKS.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                className={`text-sm tracking-widest transition-colors ${
                  pathname.startsWith(href) ? 'text-gold' : 'text-charcoal/80'
                }`}
              >
                {label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </header>
  )
}
