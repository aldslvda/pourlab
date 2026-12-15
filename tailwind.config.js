/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        espresso: {
          950: '#120d0a',
          900: '#1c1410',
          800: '#291e18',
          700: '#3b2b22',
          600: '#523c30',
        },
        crema: {
          100: '#faf6f0',
          200: '#f3eadc',
          300: '#e5d4bc',
          400: '#d4b48c',
          500: '#c08c54',
          600: '#a36a35',
        },
      },
      fontFamily: {
        sans: ['"Inter"', '"Noto Sans SC"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
