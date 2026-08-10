/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#0A2E29",
          900: "#0C3B34",
          800: "#0F4C42",
        },
        brand: {
          50: "#EAF7F1",
          100: "#D2EEE1",
          400: "#2FAE83",
          500: "#12946A",
          600: "#0D7F5B",
          700: "#0A6B4C",
        },
        surface: {
          DEFAULT: "#F3F8F6",
          card: "#FFFFFF",
          muted: "#EEF4F1",
        },
        accent: {
          coral: "#F4694A",
          rose: "#EF4462",
          amber: "#F0A63B",
        },
      },
      fontFamily: {
        display: ["'Manrope'", "system-ui", "sans-serif"],
        body: ["'Inter'", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 2px 18px rgba(15, 76, 66, 0.06)",
        pop: "0 8px 24px rgba(15, 76, 66, 0.14)",
      },
      borderRadius: {
        xl2: "1.25rem",
      },
    },
  },
  plugins: [],
};
