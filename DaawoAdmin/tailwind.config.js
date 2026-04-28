/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#1F80E0",
        primaryDark: "#1660AA",
        background: "#030B17",
        surface: "#0F172A",
        card: "#141B29",
        textSecondary: "#8F98A0",
        border: "#1F2937",
      },
      backgroundImage: {
        'hotstar-gradient': 'linear-gradient(to bottom, transparent, rgba(3, 11, 23, 0.8), #030B17)',
      }
    },
  },
  plugins: [],
}
