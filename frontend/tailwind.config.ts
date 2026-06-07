import type { Config } from "tailwindcss";

const config: Config = {
  // Enable class-based dark mode; we add the `dark` class on <html> in layout.
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./hooks/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // App surface palette (dark mode by default).
        base: "#0b0e14", // main background
        surface: "#11151f", // sidebar / panels
        card: "#161b27", // cards
        cardHover: "#1c2230",
        border: "#232a3a",
        accent: {
          DEFAULT: "#6366f1", // indigo-500
          hover: "#7c83fb",
          soft: "#312e81",
        },
      },
      keyframes: {
        "pulse-rec": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.35" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
        "fade-in": {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "pulse-rec": "pulse-rec 1.1s ease-in-out infinite",
        shimmer: "shimmer 1.5s infinite",
        "fade-in": "fade-in 0.25s ease-out",
      },
    },
  },
  plugins: [],
};

export default config;
