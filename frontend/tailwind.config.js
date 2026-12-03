import animatePlugin from 'tailwindcss-animate';

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        chess: {
          bg: '#161512',
          panel: '#262421',
          panelAlt: '#211f1c',
          border: '#312e2b',
          borderLight: '#3d3a35',
          green: '#81b64c',
          greenHover: '#95c95e',
          text: '#bababa',
        },
      },
    },
  },
  plugins: [animatePlugin],
};
