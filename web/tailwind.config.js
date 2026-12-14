const tokens = require("../replica/design/tailwind.tokens.js");
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { ...tokens, extend: { maxWidth: { content: "1040px" }, width: { sidebar: "240px" }, height: { header: "56px", tabbar: "64px" } } },
  plugins: [],
};
