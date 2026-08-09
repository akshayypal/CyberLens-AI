/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        navy: {
          950: '#0B1120',
          900: '#0d1526',
          800: '#111e33',
          700: '#172540',
        },
        accent: {
          blue: '#3B82F6',
          cyan: '#22D3EE',
        },
        hosted: {
          bg: '#041c19', // deep teal background
          nav: '#112a27', // lighter teal for navbar
          mint: '#77f2c1', // bright mint accent
        }
      },
      backgroundImage: {
        'accent-gradient': 'linear-gradient(135deg, #3B82F6, #22D3EE)',
        'accent-gradient-hover': 'linear-gradient(135deg, #2563EB, #06B6D4)',
      },
      backdropBlur: {
        glass: '20px',
      },
      boxShadow: {
        'glass': '0 4px 30px rgba(0, 0, 0, 0.3)',
        'glass-hover': '0 8px 40px rgba(59, 130, 246, 0.2)',
        'glow-blue': '0 0 40px rgba(59, 130, 246, 0.25)',
      },
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'float-slow': 'float 9s ease-in-out infinite',
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-12px)' },
        },
      },
    },
  },
  plugins: [],
}
