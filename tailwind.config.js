/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Cormorant Garamond"', 'Georgia', '"Times New Roman"', 'serif'],
      },
      colors: {
        canvas: '#FAF8F5',
        linen: '#F3EFEA',
        stoneLine: '#E6E0D8',
        ink: {
          DEFAULT: '#161412',
          soft: '#3D3833',
          secondary: '#57524C',
          muted: '#7E776F',
        },
        brand: {
          DEFAULT: '#BE1E44',
          hover: '#9E1636',
          soft: '#FBF0F2',
          border: '#F2CCD5',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(22, 20, 18, 0.04), 0 8px 24px -12px rgba(22, 20, 18, 0.08)',
        cardHover: '0 4px 10px rgba(22, 20, 18, 0.06), 0 22px 44px -18px rgba(22, 20, 18, 0.16)',
        elevated: '0 24px 60px -24px rgba(22, 20, 18, 0.22)',
        subtle: '0 1px 3px rgba(22, 20, 18, 0.05)',
      },
      borderRadius: {
        editorial: '1.25rem',
      },
      transitionTimingFunction: {
        editorial: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};
