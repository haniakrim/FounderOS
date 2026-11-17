/** @type {import('tailwindcss').Config} */
const design = require("../replica/design/tailwind.theme.js");

const { colors, fontFamily, fontSize, borderRadius, boxShadow } = design.theme.extend;

module.exports = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors,
      fontFamily,
      fontSize,
      borderRadius,
      boxShadow,
    },
  },
  plugins: [],
};
