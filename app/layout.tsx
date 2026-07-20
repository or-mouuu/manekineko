import type { Metadata } from 'next'
import { Noto_Serif_JP, Noto_Sans_JP } from 'next/font/google'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import CartProvider from '@/components/CartProvider'
import './globals.css'

// 不限定 subset（CJK 字型過大不宜 preload）；preload:false 讓中日文字完整涵蓋
const notoSerifJP = Noto_Serif_JP({
  weight: ['400', '600'],
  variable: '--font-noto-serif-jp',
  display: 'swap',
  preload: false,
})

const notoSansJP = Noto_Sans_JP({
  weight: ['400', '500'],
  variable: '--font-noto-sans-jp',
  display: 'swap',
  preload: false,
})

export const metadata: Metadata = {
  title: { default: '招貓堂', template: '%s | 招貓堂' },
  description: '精選招財貓、昭和骨董器物與手工製品，每一件都是時間留下的禮物。',
  openGraph: {
    siteName: '招貓堂',
    locale: 'zh_TW',
    type: 'website',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-TW" className={`${notoSerifJP.variable} ${notoSansJP.variable}`}>
      <body className="bg-cream text-ink antialiased">
        <CartProvider>
          <Header />
          <div className="pt-16">{children}</div>
          <Footer />
        </CartProvider>
      </body>
    </html>
  )
}
