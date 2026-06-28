'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCart } from './CartProvider'

const NAV_LINKS = [
  { href: '/shop', label: '線上商店' },
  { href: '/blog', label: '部落格' },
  { href: '/shopping-guide', label: '購物須知' },
  { href: '/about', label: '關於我們' },
]

export default function Header() {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const { totalCount } = useCart()

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-ink border-b border-white/10">
      <nav className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link
          href="/"
          className="font-serif text-xl text-cream tracking-widest hover:text-gold transition-colors"
        >
          招貓堂
        </Link>

        {/* Desktop */}
        <div className="hidden md:flex items-center gap-8">
          {NAV_LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={`text-sm tracking-widest transition-colors ${
                pathname.startsWith(href) ? 'text-gold' : 'text-warm hover:text-cream'
              }`}
            >
              {label}
            </Link>
          ))}

          {/* Cart icon */}
          <Link href="/cart" className="relative text-warm hover:text-cream transition-colors">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M1 1h2l2.4 9h9.1l2-7H5.8" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="8" cy="18" r="1" fill="currentColor" stroke="none" />
              <circle cx="14" cy="18" r="1" fill="currentColor" stroke="none" />
            </svg>
            {totalCount > 0 && (
              <span className="absolute -top-1.5 -right-2 bg-gold text-ink text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                {totalCount > 9 ? '9+' : totalCount}
              </span>
            )}
          </Link>
        </div>

        {/* Mobile right: cart + hamburger */}
        <div className="md:hidden flex items-center gap-4">
          <Link href="/cart" className="relative text-warm">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M1 1h2l2.4 9h9.1l2-7H5.8" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="8" cy="18" r="1" fill="currentColor" stroke="none" />
              <circle cx="14" cy="18" r="1" fill="currentColor" stroke="none" />
            </svg>
            {totalCount > 0 && (
              <span className="absolute -top-1.5 -right-2 bg-gold text-ink text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                {totalCount > 9 ? '9+' : totalCount}
              </span>
            )}
          </Link>

          <button onClick={() => setOpen(!open)} aria-label="選單" className="text-cream p-1">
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

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden bg-ink border-t border-white/10 px-6 py-6 flex flex-col gap-6">
          {NAV_LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className={`text-sm tracking-widest ${
                pathname.startsWith(href) ? 'text-gold' : 'text-warm'
              }`}
            >
              {label}
            </Link>
          ))}
        </div>
      )}
    </header>
  )
}
