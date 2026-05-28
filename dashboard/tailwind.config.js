/** @type {import('tailwindcss').Config} */
/*
 * Palette designed to match the "Survey App UI Kit" used in the Unity
 * companion app. Existing components keep their original `slate-*`,
 * `cyan-*`, `rose-*`, ... class names but now resolve to a light, clean
 * design system (background #F2F3F5, surface #FFFFFF, primary navy
 * #1F2937, text ink #16284D, border #E5E7EB).
 *
 *  Background  -> slate-950 (#F2F3F5)
 *  Surface     -> slate-900 (#FFFFFF)
 *  Border line -> slate-800 / slate-700 (#E5E7EB / #D1D5DB)
 *  Body text   -> slate-400 (#6B7280)
 *  Strong text -> slate-100 / white (#1F2937 / #16284D)
 *  Primary     -> cyan-400 (#1F2937 navy)
 *  Accent      -> cyan-300 (#16284D ink navy)
 */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Inter",
          '"Source Sans 3"',
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
        display: [
          '"Instrument Serif"',
          "Inter",
          "ui-serif",
          "Georgia",
          "serif",
        ],
        mono: [
          '"JetBrains Mono"',
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "monospace",
        ],
      },
      fontSize: {
        display: [
          "3.5rem",
          { lineHeight: "1", letterSpacing: "-0.025em", fontWeight: "500" },
        ],
        hero: [
          "2.5rem",
          { lineHeight: "1.05", letterSpacing: "-0.02em", fontWeight: "600" },
        ],
      },
      colors: {
        white: "#16284D",
        slate: {
          50: "#16284D",
          100: "#1F2937",
          200: "#1F2937",
          300: "#374151",
          400: "#6B7280",
          500: "#9CA3AF",
          600: "#9CA3AF",
          700: "#E5E7EB",
          800: "#E5E7EB",
          900: "#FFFFFF",
          950: "#F2F3F5",
        },
        cyan: {
          50: "#16284D",
          100: "#1F2937",
          200: "#16284D",
          300: "#16284D",
          400: "#1F2937",
          500: "#16284D",
          600: "#0F1F3D",
          700: "#0A1A33",
          800: "#08152A",
          900: "#06101F",
          950: "#020817",
        },
        rose: {
          50: "#7F1D1D",
          100: "#7F1D1D",
          200: "#991B1B",
          300: "#B91C1C",
          400: "#DC2626",
          500: "#EF4444",
          600: "#F87171",
          700: "#FCA5A5",
          800: "#FECACA",
          900: "#FEE2E2",
          950: "#FFF1F2",
        },
        emerald: {
          50: "#064E3B",
          100: "#065F46",
          200: "#047857",
          300: "#059669",
          400: "#10B981",
          500: "#10B981",
          600: "#34D399",
          700: "#6EE7B7",
          800: "#A7F3D0",
          900: "#D1FAE5",
          950: "#ECFDF5",
        },
        amber: {
          50: "#78350F",
          100: "#78350F",
          200: "#92400E",
          300: "#B45309",
          400: "#F59E0B",
          500: "#F59E0B",
          600: "#FBBF24",
          700: "#FCD34D",
          800: "#FDE68A",
          900: "#FEF3C7",
          950: "#FFFBEB",
        },
        sky: {
          50: "#0C4A6E",
          100: "#0C4A6E",
          200: "#0369A1",
          300: "#0284C7",
          400: "#0EA5E9",
          500: "#0EA5E9",
          600: "#38BDF8",
          700: "#7DD3FC",
          800: "#BAE6FD",
          900: "#E0F2FE",
          950: "#F0F9FF",
        },
        fuchsia: {
          50: "#86198F",
          100: "#86198F",
          200: "#A21CAF",
          300: "#C026D3",
          400: "#D946EF",
          500: "#D946EF",
          600: "#E879F9",
          700: "#F0ABFC",
          800: "#F5D0FE",
          900: "#FAE8FF",
          950: "#FDF4FF",
        },
        ink: {
          DEFAULT: "#16284D",
          soft: "#1F2937",
          muted: "#6B7280",
        },
        surface: {
          DEFAULT: "#FFFFFF",
          subtle: "#F8F9FB",
          muted: "#F2F3F5",
        },
        line: {
          DEFAULT: "#E5E7EB",
          strong: "#D1D5DB",
        },
      },
      boxShadow: {
        card: "0 1px 2px rgba(22, 40, 77, 0.04), 0 1px 3px rgba(22, 40, 77, 0.06)",
        elevated: "0 8px 24px -12px rgba(22, 40, 77, 0.18)",
        hero: "0 24px 60px -28px rgba(22, 40, 77, 0.32)",
      },
      backgroundImage: {
        "grid-faint":
          "radial-gradient(circle at 1px 1px, rgba(22, 40, 77, 0.08) 1px, transparent 0)",
        "hero-navy":
          "linear-gradient(135deg, #16284D 0%, #1F2937 55%, #2A3A5C 100%)",
        "hero-warm":
          "linear-gradient(135deg, #FFFFFF 0%, #F8F9FB 50%, #EEF1F7 100%)",
      },
      backgroundSize: {
        "grid-faint": "20px 20px",
      },
      borderRadius: {
        xl: "0.75rem",
        "2xl": "1rem",
        "3xl": "1.25rem",
      },
    },
  },
  plugins: [],
};
