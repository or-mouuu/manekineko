import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        ink:        '#1c1c1c',
        vermillion: '#b83232',
        gold:       '#b3924a',   // 調沉穩：原 #c9a84c
        paper:      '#f4ede0',
        cream:      '#faf6ef',
        mist:       '#f0ece3',   // 淺暖白，明亮層次
        warm:       '#e2d9cc',
        stone:      '#cdc4b4',   // 淺暖灰，邊線/次要
        charcoal:   '#3d3530',
      },
      fontFamily: {
        serif: ['var(--font-noto-serif-jp)', 'serif'],
        sans:  ['var(--font-noto-sans-jp)', 'sans-serif'],
      },
      transitionTimingFunction: {
        soft: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      keyframes: {
        'fade-rise': {
          '0%':   { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'badge-pop': {
          '0%':   { transform: 'scale(0.6)' },
          '60%':  { transform: 'scale(1.15)' },
          '100%': { transform: 'scale(1)' },
        },
      },
      animation: {
        'fade-rise':  'fade-rise 0.7s cubic-bezier(0.22, 1, 0.36, 1) both',
        'fade-in':    'fade-in 0.5s ease-out both',
        'badge-pop':  'badge-pop 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
        'page-enter': 'fade-in 0.45s cubic-bezier(0.22, 1, 0.36, 1) both',
      },
    },
  },
  plugins: [],
}

export default config
