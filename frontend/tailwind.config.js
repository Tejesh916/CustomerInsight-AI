/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        navy: {
          950: '#050816',
          900: '#090E23',
          850: '#0D1430',
          800: '#111A3A',
        },
        indigoPulse: '#6366F1',
        violetGlow: '#8B5CF6',
        electricBlue: '#3B82F6',
        cyanAccent: '#06B6D4',
      },
      boxShadow: {
        glass: '0 8px 32px rgba(2, 6, 23, 0.45)',
        glow: '0 0 28px rgba(99, 102, 241, 0.22)',
      },
    },
  },
  plugins: [],
}
