/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', 'Geist', 'system-ui', 'sans-serif'],
        sans: ['Geist', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        accent: {
          DEFAULT: '#6366F1',
          hover: '#4F46E5',
          cyan: '#22D3EE',
          violet: '#8B5CF6',
        },
        obsidian: {
          bg: '#080C14',
          surface: '#101827',
          elevated: '#172337',
          text: '#F1F5F9',
          muted: '#94A3B8',
          success: '#34D399',
          error: '#FB7185',
          warning: '#FBBF24',
        },
      },
      borderRadius: {
        lg: '10px',
        xl: '14px',
        '2xl': '18px',
      },
    },
  },
  plugins: [],
}
