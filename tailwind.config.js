/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "./.storybook/**/*.{js,ts,jsx,tsx}",
    "./stories/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        grid: {
          border: "var(--grid-border, #e5e7eb)",
          header: "var(--grid-header-bg, #f9fafb)",
          pinned: "var(--grid-pinned-bg, #f3f4f6)",
          error: "var(--grid-error, #dc2626)",
          focus: "var(--grid-focus-ring, #3b82f6)",
        },
      },
      spacing: {
        "cell-px": "var(--grid-cell-px, 0.75rem)",
        "cell-py": "var(--grid-cell-py, 0.5rem)",
      },
    },
  },
  plugins: [],
};
