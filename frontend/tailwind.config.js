/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        fpl: {
          primary: '#37003c',
          secondary: '#00ff87',
          accent: '#ff2882',
        }
      }
    },
  },
  plugins: [],
}
