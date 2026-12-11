/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#20243a',
        lavender: '#7366e8',
      },
      boxShadow: {
        panel: '0 12px 35px rgba(34, 39, 67, 0.07)',
      },
    },
  },
  plugins: [],
};
