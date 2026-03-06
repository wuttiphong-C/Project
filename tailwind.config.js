/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./views/**/*.{html,ejs}",
    "./public/**/*.html",
    "./public/js/**/*.js"
  ],
  theme: {
    extend: {
      colors: {
        rice: {
          50: '#faf8f3',
          100: '#f5f1e8',
          200: '#ede5d7',
          300: '#e0d4ba',
          400: '#c9b89a',
          500: '#b39d7e',
          600: '#9d8566',
          700: '#806b52',
          800: '#6a5844',
          900: '#564637',
        },
        grain: {
          50: '#fffbf0',
          100: '#fff7e6',
          500: '#f4c430',
          600: '#e6b800',
        },
      },
      fontFamily: {
        sans: [
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          '"Helvetica Neue"',
          'Arial',
          'sans-serif',
        ],
      },
      boxShadow: {
        subtle: '0 2px 8px rgba(0, 0, 0, 0.08)',
        card: '0 4px 12px rgba(0, 0, 0, 0.1)',
      },
      borderRadius: {
        'md': '0.375rem',
        'lg': '0.5rem',
        'xl': '0.75rem',
      },
    },
  },
  plugins: [],
}
