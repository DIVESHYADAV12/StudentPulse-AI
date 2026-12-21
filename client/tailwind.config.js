/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          50: '#ecfdf5',
          100: '#d1fae5',
          200: '#a7f3d0',
          300: '#6ee7b7',
          400: '#34d399',
          500: '#10b981',
          600: '#059669',
          700: '#047857',
          800: '#065f46',
          900: '#064e3b',
          950: '#022c22',
        },
        cream: {
          50: '#FAF8F5',
          100: '#F5F2EB',
          200: '#ECE6DC',
          300: '#DFD7C7',
          400: '#CFC2AC',
          500: '#BFAD91',
        },
        navy: {
          800: '#1E293B',
          900: '#0F172A',
          950: '#0A1128',
        },
        // Semantic token bindings (dark-mode ready via CSS variables)
        surface: {
          DEFAULT: 'var(--color-surface)',
          subtle: 'var(--color-surface-subtle)',
          muted: 'var(--color-surface-muted)',
          canvas: 'var(--color-bg-canvas)',
        },
        ink: {
          primary: 'var(--color-text-primary)',
          secondary: 'var(--color-text-secondary)',
          muted: 'var(--color-text-muted)',
        },
        line: {
          DEFAULT: 'var(--color-border)',
          strong: 'var(--color-border-strong)',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      fontSize: {
        'page-title': ['1.875rem', { lineHeight: '2.25rem', letterSpacing: '-0.025em', fontWeight: '800' }],
        'section-title': ['1.125rem', { lineHeight: '1.625rem', letterSpacing: '-0.015em', fontWeight: '700' }],
        'stat-value': ['1.75rem', { lineHeight: '2.125rem', letterSpacing: '-0.025em', fontWeight: '800' }],
      },
      borderRadius: {
        card: 'var(--radius-card)',
        control: 'var(--radius-control)',
        pill: 'var(--radius-pill)',
      },
      maxWidth: {
        page: '1200px',
      },
      boxShadow: {
        soft: 'var(--shadow-soft)',
        card: 'var(--shadow-card)',
        premium: 'var(--shadow-elevated)',
      },
      transitionDuration: {
        fast: '150ms',
      },
    },
  },
  plugins: [],
};
