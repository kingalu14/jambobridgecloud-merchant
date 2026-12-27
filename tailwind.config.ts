import type { Config } from "tailwindcss";

const config: Config = {
  theme: {
    extend: {
      colors: {
        primary: "#00A884", // your logo’s main color
        secondary: "#FFB800", // accent
        accent: "#00A884", // highlight
        gold: "#f7c032",
        neutral: "#f5f5f5",
      },
    },
  },
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./pages/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
  ],
  plugins: [],
};

export default config;
