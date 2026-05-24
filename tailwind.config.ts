import type { Config } from "tailwindcss";

export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg:      'var(--bg)',
        surface: 'var(--surface)',
        card:    'var(--card)',
        card2:   'var(--card2)',
        border:  'var(--border)',
        border2: 'var(--border2)',
        cyan:    'var(--cyan)',
        green:   'var(--green)',
        red:     'var(--red)',
        orange:  'var(--orange)',
        purple:  'var(--purple)',
        yellow:  'var(--yellow)',
        'app-text':   'var(--text)',
        muted:   'var(--muted)',
        muted2:  'var(--muted2)',
        muted3:  'var(--muted3)',
      },
      fontFamily: {
        sans: ['DM Sans', 'Segoe UI', 'sans-serif'],
        mono: ['DM Mono', 'Courier New', 'monospace'],
        display: ['Bebas Neue', 'sans-serif'],
      },
    },
  },
  plugins: [],
} satisfies Config;
