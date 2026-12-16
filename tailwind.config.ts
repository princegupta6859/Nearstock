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
          primary: '#963D22',
          'primary-hover': '#7F321D',
          'primary-light': '#C77A5E',
        },
        sand: {
          50: '#FCFAF8',
          100: '#F5EEE8',
          200: '#E8DED6',
          300: '#D9C9BE',
          400: '#C5AC9D',
          500: '#A98A79',
        },
        brown: {
          50: '#F7F4F2',
          100: '#EDE5E0',
          200: '#DCCFC8',
          300: '#C4B1A7',
          400: '#A28D82',
          500: '#806D63',
          600: '#66544B',
          700: '#51413A',
          800: '#40332D',
          900: '#211915',
          950: '#17110E',
        },
        success: {
          DEFAULT: '#247344',
          light: '#E8F3EC',
        },
        warning: {
          DEFAULT: '#B7791F',
          light: '#FBF3E3',
        },
        error: {
          DEFAULT: '#B93838',
          light: '#FCECEC',
        },
        border: {
          DEFAULT: '#E8DED6',
          light: '#F1EAE5',
        },
        background: {
          DEFAULT: '#FFFFFF',
        },
        card: '#F5EEE8',
        text: {
          primary: '#211915',
          secondary: '#40332D',
          muted: '#51413A',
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
        'card': '0 1px 3px 0 rgb(33 25 21 / 0.06), 0 1px 2px -1px rgb(33 25 21 / 0.04)',
        'card-hover': '0 10px 25px -5px rgb(33 25 21 / 0.08), 0 8px 10px -6px rgb(33 25 21 / 0.05)',
        'btn': '0 2px 8px 0 rgb(150 61 34 / 0.22)',
        'btn-hover': '0 6px 16px 0 rgb(150 61 34 / 0.30)',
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
