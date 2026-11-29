/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/app/**/*.{js,jsx}",
    "./src/components/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Brand palette derived from the Purebreed leaf mark.
        forest: {
          DEFAULT: "#0E3B22", // deep leaf shadow — headings, dark buttons, footer
          50: "#EAF3EC",
          100: "#CFE4D5",
          400: "#1E7A45",
          700: "#123A22",
          900: "#08240F",
        },
        leaf: {
          DEFAULT: "#178A4C", // primary brand green (buttons, links, price)
          light: "#3FBE73",
        },
        mint: {
          DEFAULT: "#4ADE80", // bright gradient highlight from the logo
          soft: "#B7F3D0",
        },
        turmeric: {
          DEFAULT: "#E8A33D", // spice-inspired accent — sale badges, ratings
          soft: "#FBEAD0",
        },
        pistachio: "#D6EBD3", // soft green panels
        // Page background + soft tints: very light greens taken from the logo palette.
        cream: {
          DEFAULT: "#F3F9F4",
          100: "#E5F1E8",
        },
        // `sage` is kept as the name of the soft neutral tints used across the site; soft logo-green tint.
        sage: {
          50: "#F3F9F4", // app background
          100: "#E5F1E8",
        },
        ink: "#10261A",
      },
      fontFamily: {
        // Anton has no Bengali glyphs, so Bangla falls through to Hind Siliguri.
        display: ["var(--font-anton)", "var(--font-hind-siliguri)", "Impact", "Arial Narrow", "sans-serif"],
        body: ["var(--font-inter)", "var(--font-hind-siliguri)", "ui-sans-serif", "system-ui", "sans-serif"],
        bangla: ["var(--font-hind-siliguri)", "ui-sans-serif", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(11,61,34,0.06), 0 8px 24px -12px rgba(11,61,34,0.18)",
      },
      borderRadius: {
        xl2: "1.25rem",
      },
      keyframes: {
        riseIn: {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        riseIn: "riseIn 0.5s ease-out both",
      },
    },
  },
  plugins: [],
};
