/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        charcoal: {
          DEFAULT: '#1d1e1b',
          deep: '#151614',
          card: '#232420',
          line: '#32342e',
        },
        cream: {
          DEFAULT: '#fff1ce',
          soft: '#fff8e7',
          deep: '#f7e2b2',
        },
        brand: {
          emerald: '#3aa17e',
          emeraldDark: '#2a7f62',
          orange: '#f58a1f',
          yellow: '#f9b932',
          sky: '#4f8fc9',
          coral: '#e85a4f',
          navy: '#232d5e',
          indigo: '#4f46e5',
        },
      },
      fontFamily: {
        display: ['"Archivo Black"', '"Plus Jakarta Sans"', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 20px rgba(29, 30, 27, 0.06)',
        card: '0 10px 30px rgba(29, 30, 27, 0.08)',
        pop: '0 14px 36px rgba(29, 30, 27, 0.18)',
      },
    },
  },
  plugins: [],
};
