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
        gold:       '#c9a84c',
        paper:      '#f4ede0',
        cream:      '#faf6ef',
        warm:       '#e2d9cc',
        charcoal:   '#3d3530',
      },
      fontFamily: {
        serif: ['var(--font-noto-serif-jp)', 'serif'],
        sans:  ['var(--font-noto-sans-jp)', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

export default config
