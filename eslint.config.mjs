import nextVitals from "eslint-config-next/core-web-vitals";

const config = [
  {
    ignores: [
      ".next/**",
      ".codex/**",
      ".superpowers/**",
      "docs/audits/**",
      "node_modules/**",
      "playwright-report/**",
    ],
  },
  ...nextVitals,
];

export default config;
