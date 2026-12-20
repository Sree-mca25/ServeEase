/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#071423',
          light: '#0E2238',
          soft: '#142E4B',
        },
        brand: {
          DEFAULT: '#3979F6',
          hover: '#2B67DF',
          light: '#EBF2FF',
        },
        cyanaccent: {
          DEFAULT: '#35C5D0',
          light: '#E6F9FA',
        },
        surface: {
          bg: '#F6F8FC',
          card: '#FFFFFF',
          muted: '#F1F5F9',
          border: '#E5EAF2',
        },
        ink: {
          DEFAULT: '#111827',
          secondary: '#64748B',
          muted: '#94A3B8',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(7, 20, 35, 0.04), 0 4px 16px -4px rgba(7, 20, 35, 0.05)',
        soft: '0 8px 30px -12px rgba(7, 20, 35, 0.12)',
      },
    },
  },
  plugins: [],
};
