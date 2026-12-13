import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "#FAF7F2",
        surface: "#FFFFFF",
        ink: "#171717",
        muted: "#6B6560",
        saffron: {
          50: "#FFF5ED",
          100: "#FFE8D4",
          200: "#FED7AA",
          500: "#EA580C",
          600: "#C2410C",
          700: "#9A3412",
        },
        mint: {
          50: "#ECFDF5",
          100: "#D1FAE5",
          600: "#059669",
          700: "#047857",
        },
        amber: {
          50: "#FFFBEB",
          200: "#FDE68A",
          500: "#D97706",
          800: "#92400E",
        },
      },
      fontFamily: {
        sans: ["var(--font-plus-jakarta)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(23, 23, 23, 0.04), 0 4px 16px rgba(23, 23, 23, 0.03)",
        elevated: "0 6px 24px rgba(23, 23, 23, 0.08), 0 1px 3px rgba(23, 23, 23, 0.04)",
        float: "0 16px 40px rgba(23, 23, 23, 0.12)",
      },
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(4px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.22s ease-out forwards",
      },
    },
  },
  plugins: [],
};

export default config;
