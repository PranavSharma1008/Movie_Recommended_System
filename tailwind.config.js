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
        cinema: {
          950: '#050608',
          900: '#090b10',
          850: '#0f1219',
          800: '#141822',
          750: '#1a202c',
          700: '#232938',
          600: '#31394e',
          500: '#495370',
          accent: '#e50914',
          accentHover: '#c40812',
          gold: '#f5c518',
          cyan: '#22d3ee'
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        display: ['Montserrat', 'Inter', 'sans-serif'],
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'hero-gradient': 'linear-gradient(to top, #050608 4%, rgba(5, 6, 8, 0.78) 42%, rgba(5, 6, 8, 0.18) 100%)',
        'card-gradient': 'linear-gradient(to top, rgba(5, 6, 8, 0.96) 0%, rgba(5, 6, 8, 0.45) 55%, rgba(5, 6, 8, 0) 100%)'
      },
      boxShadow: {
        'glow-red': '0 10px 30px -6px rgba(229, 9, 20, 0.45)',
        'glow-cyan': '0 10px 30px -6px rgba(34, 211, 238, 0.35)',
        'glow-gold': '0 10px 30px -6px rgba(245, 197, 24, 0.35)',
        'card': '0 16px 36px -10px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(255, 255, 255, 0.06)',
        'theater': '0 30px 70px -15px rgba(0, 0, 0, 0.9), 0 0 0 1px rgba(255, 255, 255, 0.08)'
      }
    },
  },
  plugins: [],
}
