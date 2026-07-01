import type { Config } from 'tailwindcss'

// Tailwind CSS v4 - Minimal config
// Theme customization is done in globals.css using CSS variables and @theme directive
export default {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
} satisfies Config
