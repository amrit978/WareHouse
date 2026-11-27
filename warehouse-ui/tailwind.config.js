/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        nodenza: {
          midnight: '#07050E',
          surface: '#0E0A1D',
          card: '#140F28',
          cardHover: '#1B1535',
          border: 'rgba(255, 255, 255, 0.09)',
          borderGlow: 'rgba(123, 44, 191, 0.4)',
          purple: '#32006F',
          violet: '#7B2CBF',
          ice: '#E6EFFF',
          cyan: '#38BDF8',
          emerald: '#10B981',
          rose: '#F43F5E',
          amber: '#F59E0B',
        }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        'glow-purple': '0 0 25px -3px rgba(123, 44, 191, 0.35)',
        'glow-cyan': '0 0 25px -3px rgba(56, 189, 248, 0.35)',
        'glow-emerald': '0 0 25px -3px rgba(16, 185, 129, 0.35)',
        'glow-rose': '0 0 25px -3px rgba(244, 63, 94, 0.35)',
        'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.5)',
      }
    },
  },
  plugins: [],
}
