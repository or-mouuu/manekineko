import Link from 'next/link'

export default function Footer() {
  return (
    <footer className="bg-mist text-charcoal border-t border-stone/60 mt-24">
      <div className="max-w-6xl mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-3 gap-12">
        {/* Brand */}
        <div>
          <p className="font-serif text-xl text-ink tracking-widest mb-2">招貓堂</p>
          <p className="text-xs tracking-wider text-charcoal/50 mb-4">招財貓と日本の古道具</p>
          <p className="text-xs leading-loose text-charcoal/50">
            蒐羅昭和時代的溫柔記憶。<br />
            每一件都是獨一無二的原件。
          </p>
        </div>

        {/* Links */}
        <div>
          <p className="text-xs tracking-widest text-charcoal/40 uppercase mb-4">選單</p>
          <ul className="space-y-3">
            {[
              { href: '/shop', label: '線上商店' },
              { href: '/blog', label: '部落格' },
              { href: '/shopping-guide', label: '購物須知' },
              { href: '/about', label: '關於我們' },
            ].map(({ href, label }) => (
              <li key={href}>
                <Link href={href} className="text-sm text-charcoal/70 hover:text-ink transition-colors ease-soft">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Contact */}
        <div>
          <p className="text-xs tracking-widest text-charcoal/40 uppercase mb-4">聯絡</p>
          <ul className="space-y-3 text-sm">
            <li>
              <a href="mailto:or.mouuu@gmail.com" className="text-charcoal/70 hover:text-ink transition-colors ease-soft">
                or.mouuu@gmail.com
              </a>
            </li>
            <li className="text-charcoal/50 text-xs leading-loose">
              訂單問題・商品諮詢<br />
              週一至週五 10:00–18:00
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-stone/50 max-w-6xl mx-auto px-6 py-6 flex flex-col md:flex-row justify-between items-center gap-2">
        <p className="text-xs text-charcoal/40">© 2025 招貓堂 Manekineko-do. All rights reserved.</p>
        <p className="text-xs text-charcoal/40">招財貓と日本の古道具</p>
      </div>
    </footer>
  )
}
