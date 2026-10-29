/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        unifeb: {
          navy: '#1B2A5E',
          'navy-hover': '#15214A',
          cyan: '#1E9FD0',
          'cyan-hover': '#1886B0',
          'cyan-subtle': '#EAF6FB',
          white: '#FFFFFF',
          surface: '#F3F6FA',
          border: '#DCE4EE',
          text: '#1A1F36',
          'text-muted': '#5A667F',
          gold: '#C9A13B',
          error: '#C62828',
          'error-bg': '#FFEBEE',
          success: '#2E7D32',
          'success-bg': '#E8F5E9',
          dark: {
            bg: '#0F1730',
            card: '#1A2547',
            surface: '#1A2547',
            border: '#283763',
            text: '#F3F6FA',
            'text-muted': '#A4B3C6',
          },
        },
      },
      fontFamily: {
        sans: ['"Public Sans"', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '6px',
        md: '8px',
        lg: '8px',
      },
      transitionDuration: {
        DEFAULT: '150ms',
      },
    },
  },
  plugins: [],
};
