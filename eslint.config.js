import js from "@eslint/js";
import ts from "typescript-eslint";

export default ts.config(
  {
    ignores: [
      "node_modules/**",
      "build/**",
      ".react-router/**",
      "app/api/schema.d.ts",
      "playwright-report/**",
      "test-results/**",
    ],
  },
  js.configs.recommended,
  ...ts.configs.recommended,
  {
    rules: {
      "no-nested-ternary": "error",
      "one-var": ["error", "never"],
      curly: ["error", "all"],
    },
  },
  {
    files: ["**/*.{js,mjs}"],
    languageOptions: {
      globals: {
        process: "readonly",
        console: "readonly",
        fetch: "readonly",
        AbortSignal: "readonly",
        Request: "readonly",
      },
    },
  },
  {
    files: ["app/routes/**/*.tsx"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "Literal[value=/#[0-9a-fA-F]{3,8}\\b/]",
          message: "Use a design token, not a raw hex color.",
        },
        {
          selector:
            "JSXAttribute[name.name='className'] Literal[value=/\\[[^\\]]+\\]/]",
          message: "Define reusable sizes in ui components or theme tokens.",
        },
      ],
    },
  },
);
