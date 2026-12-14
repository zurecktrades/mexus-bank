/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class", 
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        mexus: {
          navy: "#071B49",
          blue: "#1264E8",
          light: "#EAF2FF",
          background: "#F5F7FB",
          white: "#FFFFFF",
          text: "#1E293B",
          muted: "#64748B",
          border: "#E2E8F0",
          success: "#16A34A",
          danger: "#DC2626",
          warning: "#F59E0B",
          darkBg: "#050B18",
          darkCard: "#0D162C",
          darkBorder: "#1E293B",
          darkText: "#F8FAFC",
          darkMuted: "#94A3B8",
        },
      },
    },
  },
  plugins: [],
};