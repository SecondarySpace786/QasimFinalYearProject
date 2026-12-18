import forms from '@tailwindcss/forms'

const withVar = (name) => `rgb(var(${name}) / <alpha-value>)`

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: withVar('--brand'), 2: withVar('--brand-2') },
        ink: {
          50: '#F3F5F9', 100: '#E4E8F0', 200: '#C9D1E0', 300: '#9DABC4', 400: '#6B7D9E',
          500: '#4A5B7C', 600: '#33435F', 700: '#22314B', 800: '#152542', 900: '#0B1F3A', 950: '#06142A',
        },
        royal: { 50: '#EEF3FF', 100: '#DCE6FE', 400: '#5B82F0', 500: '#3B63DB', 600: '#2A4FC2', 700: '#213F9C' },
        emerald: { 50: '#ECF8F4', 100: '#D2EFE5', 400: '#36A585', 500: '#16896A', 600: '#0E7C66', 700: '#0B6252' },
        gold: { 50: '#FBF6EA', 100: '#F5EBCF', 300: '#E2C886', 400: '#D4B163', 500: '#C9A24B', 600: '#A9853A', 700: '#86682D' },
        ivory: { DEFAULT: '#FAF7F0', 50: '#FDFCF8', 100: '#FAF7F0', 200: '#F2EDE1' },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(11,31,58,.04), 0 4px 16px -4px rgba(11,31,58,.08)',
        lift: '0 2px 4px rgba(11,31,58,.05), 0 16px 40px -12px rgba(11,31,58,.18)',
        gold: '0 0 0 1px rgba(201,162,75,.35), 0 10px 30px -10px rgba(201,162,75,.45)',
      },
      borderRadius: { xl: '0.875rem', '2xl': '1.125rem' },
      keyframes: {
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
        pulseRing: { '0%': { transform: 'scale(.9)', opacity: '.7' }, '100%': { transform: 'scale(1.6)', opacity: '0' } },
        dash: { to: { strokeDashoffset: '-20' } },
      },
      animation: {
        shimmer: 'shimmer 1.6s infinite',
        float: 'float 6s ease-in-out infinite',
        'pulse-ring': 'pulseRing 1.6s cubic-bezier(.2,.6,.4,1) infinite',
        dash: 'dash 1s linear infinite',
      },
    },
  },
  plugins: [forms],
}
