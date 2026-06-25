import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#EAECE6",
        card: "#DFE2DC",
        ink: "#0A0E14",
        mute: "#5F6470",
        rule: "#0A0E14",
        blueprint: "#1E3A8A",
        signal: "#B91C1C",
        ok: "#15803D",
        amber: "#A16207",
      },
      fontFamily: {
        display: ['"Instrument Serif"', "ui-serif", "Georgia", "serif"],
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      letterSpacing: { tightish: "-0.01em", widish: "0.08em", wide2: "0.18em" },
      boxShadow: { hard: "4px 4px 0 0 #0A0E14" },
      backgroundImage: {
        grid: "radial-gradient(circle, #0A0E14 0.6px, transparent 0.6px)",
      },
      backgroundSize: { grid: "32px 32px" },
    },
  },
  plugins: [],
};
export default config;
