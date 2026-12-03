import type { Config } from 'tailwindcss'

export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        serif: ['Playfair Display', 'serif'],
        sans: ['Montserrat', 'sans-serif'],
        script: ['Dancing Script', 'cursive'],
      },
      colors: {
        brand: {
          50: '#FFF5F5',
          100: '#FCE9EB',
          200: '#F4C2C2',
          300: '#E8AAB1',
          400: '#D4949C',
          500: '#C47F88',
          600: '#A9636D',
          700: '#874D56',
        },
        ink: '#4A4A4A',
        cream: '#FAF8F5',
        plum: {
          900: '#1E1A1D',
          800: '#2A2428',
          700: '#3A3237',
        },
      },
      keyframes: {
        fadeUp: {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        slideIn: {
          from: { opacity: '0', transform: 'translateX(16px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
      },
      animation: {
        fadeUp: 'fadeUp .35s ease-out both',
        slideIn: 'slideIn .3s ease-out both',
      },
    },
  },
  plugins: [],
} satisfies Config
