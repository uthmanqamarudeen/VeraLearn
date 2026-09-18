/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#0F1012",
        surface: "#181A1E",
        card: "#1E2026",
        border: "#2A2D35",
        primary: {
          DEFAULT: "#FF5226",
          hover: "#E84318",
          subtle: "#2E1B15",
        },
        mastery: {
          unfamiliar: "#EF4444",
          "unfamiliar-bg": "#2A1416",
          learning: "#F59E0B",
          "learning-bg": "#2B2113",
          familiar: "#3B82F6",
          "familiar-bg": "#122038",
          mastered: "#10B981",
          "mastered-bg": "#10281E",
        },
      },
    },
  },
  plugins: [],
};
