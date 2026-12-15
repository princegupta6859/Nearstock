import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: '#C96B45',
          'primary-hover': '#B85D3D',
          'primary-light': '#E8A085',
        },
        sand: {
          50: '#FAF6EF',
          100: '#F5EFE2',
          200: '#E9DDCC',
          300: '#DCC8B2',
          400: '#CBB093',
          500: '#BA9474',
        },
        brown: {
          50: '#F5F2F0',
          100: '#E8E1DB',
          200: '#D1C5BB',
          300: '#B0A094',
          400: '#8B817A',
          500: '#6B625C',
          600: '#554E48',
          700: '#443D38',
          800: '#3A332E',
          900: '#342A25',
          950: '#1D1612',
        },
        success: {
          DEFAULT: '#557A60',
          light: '#E8F0EB',
        },
        warning: {
          DEFAULT: '#D69A42',
          light: '#FDF6E8',
        },
        error: {
          DEFAULT: '#C44F4F',
          light: '#FDEEEE',
        },
        border: {
          DEFAULT: '#E8DED3',
          light: '#F0E9E0',
        },
        background: {
  DEFAULT: '#FAF6EF',
},
card: '#FFFFFF',
        text: {
          primary: '#342A25',
          secondary: '#554E48',
          muted: '#8B817A',
        },
      },
      fontFamily: {
        heading: ['var(--font-manrope)', 'system-ui', 'sans-serif'],
        body: ['var(--font-inter)', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        'card': '14px',
        'card-lg': '18px',
        'btn': '10px',
        'input': '8px',
      },
      boxShadow: {
        'card': '0 1px 3px 0 rgb(52 42 37 / 0.08), 0 1px 2px -1px rgb(52 42 37 / 0.06)',
        'card-hover': '0 10px 25px -5px rgb(52 42 37 / 0.1), 0 8px 10px -6px rgb(52 42 37 / 0.08)',
        'btn': '0 2px 8px 0 rgb(201 107 69 / 0.3)',
        'btn-hover': '0 6px 16px 0 rgb(201 107 69 / 0.4)',
      },
      transitionDuration: {
        'fast': '150ms',
        'normal': '200ms',
        'slow': '300ms',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.4s ease-out',
        'slide-down': 'slideDown 0.3s ease-out',
        'scale-in': 'scaleIn 0.2s ease-out',
        'shimmer': 'shimmer 2s infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideDown: {
          '0%': { opacity: '0', transform: 'translateY(-10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
}

export default config