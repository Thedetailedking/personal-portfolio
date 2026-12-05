import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

const eslintConfig = [
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "graphify-out/**",
      "coverage/**",
      "convex/_generated/**",
      ".agents/**",
      ".claude/**",
      "next-env.d.ts",
    ],
  },
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    files: ["src/components/**/*.{ts,tsx}"],
    rules: {
      // Structural guard: UI components must never import server-only modules directly.
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/server/*", "../server/*", "../../server/*"],
              message: "Move shared constants/types to src/lib/ instead of importing src/server/ into UI components.",
            },
          ],
        },
      ],
    },
  },
];

export default eslintConfig;
