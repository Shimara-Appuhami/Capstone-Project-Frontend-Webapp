/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["Georgia", "Times New Roman", "serif"],
        body: ["Trebuchet MS", "Segoe UI", "sans-serif"]
      },
      boxShadow: {
        soft: "0 22px 70px rgba(67, 38, 16, 0.18)"
      },
      colors: {
        ember: {
          50: "#fff5ef",
          100: "#ffe3d2",
          200: "#ffc4a3",
          500: "#bf5a2b",
          700: "#7b3117",
          900: "#35150a"
        },
        pine: {
          100: "#d7ece6",
          400: "#4d8c78",
          700: "#245545",
          900: "#102a22"
        },
        parchment: "#f4ede2"
      }
    }
  },
  plugins: []
};
