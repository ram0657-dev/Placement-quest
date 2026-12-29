/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Sora', 'Geist', 'system-ui', '-apple-system', 'sans-serif'],
        editorial: ['"Instrument Serif"', 'Georgia', '"Times New Roman"', 'serif'],
        sans: ['Geist', 'Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['"Geist Mono"', '"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
        code: ['"JetBrains Mono"', '"Geist Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        surface: {
          bg: 'var(--bg-main)',
          sidebar: 'var(--bg-sidebar)',
          header: 'var(--bg-header)',
          secondary: 'var(--bg-secondary)',
          elevated: 'var(--bg-elevated)',
          hover: 'var(--bg-hover)',
        },
        brand: {
          DEFAULT: 'var(--accent-primary)',
          contrast: 'var(--accent-contrast)',
          muted: 'var(--accent-muted)',
          line: 'var(--accent-line)',
        },
        ink: {
          primary: 'var(--text-primary)',
          secondary: 'var(--text-secondary)',
        },
        line: {
          DEFAULT: 'var(--border-color)',
        },
        status: {
          success: 'var(--color-success)',
          error: 'var(--color-error)',
          warning: 'var(--color-warning)',
        },
      },
      borderRadius: {
        none: '0px',
        sm: '4px',
        DEFAULT: '6px',
        md: '6px',
        lg: '7px',
        xl: '10px',
        '2xl': '12px',
      },
      boxShadow: {
        device: 'var(--device-shadow)',
      },
      transitionDuration: {
        fast: '140ms',
        base: '220ms',
      },
    },
  },
  plugins: [],
}
