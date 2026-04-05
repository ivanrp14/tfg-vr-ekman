/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"Source Sans 3"',
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
      },
      colors: {
        paper: {
          DEFAULT: "#0f172a",
          muted: "#1e293b",
          border: "#334155",
        },
      },
    },
  },
  plugins: [],
};
