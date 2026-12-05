/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          50: "#F0FAF9",
          100: "#DAF3F1",
          200: "#B4E6E3",
          300: "#7FD3CE",
          400: "#43B9B3",
          500: "#149E97",
          600: "#008080",
          700: "#00696A",
          800: "#005556",
          900: "#06484A",
          950: "#022F31"
        },
        mint: {
          50: "#EDFCF4",
          100: "#D3F8E5",
          200: "#A9F0CD",
          300: "#70E4AE",
          400: "#3FDFA0",
          500: "#19C584",
          600: "#0DA26C",
          700: "#0C8159",
          800: "#0C6649",
          900: "#0A543D"
        },
        ink: {
          DEFAULT: "#22343C",
          soft: "#4A5D66",
          muted: "#7C8B92"
        },
        shell: "#F0FBFA"
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["'Plus Jakarta Sans'", "Inter", "sans-serif"]
      },
      boxShadow: {
        card: "0 1px 2px rgba(16, 45, 47, 0.04), 0 8px 24px -12px rgba(16, 45, 47, 0.12)",
        pop: "0 10px 40px -12px rgba(6, 72, 74, 0.28)"
      },
      borderRadius: {
        xl: "0.9rem",
        "2xl": "1.15rem"
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" }
        },
        "scale-in": {
          from: { opacity: "0", transform: "scale(0.96)" },
          to: { opacity: "1", transform: "scale(1)" }
        }
      },
      animation: {
        "fade-in": "fade-in 0.25s ease-out",
        "scale-in": "scale-in 0.18s ease-out"
      }
    }
  },
  plugins: []
};
