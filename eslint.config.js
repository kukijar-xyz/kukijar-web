import js from "@eslint/js";
import stylistic from "@stylistic/eslint-plugin";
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
        plugins: { "@stylistic": stylistic },
        rules: {
            // Blank lines between logical blocks. Later entries win over earlier ones.
            "@stylistic/padding-line-between-statements": [
                "error",
                { blankLine: "always", prev: "import", next: "*" },
                { blankLine: "any", prev: "import", next: "import" },
                { blankLine: "always", prev: ["const", "let"], next: "*" },
                { blankLine: "any", prev: ["const", "let"], next: ["const", "let"] },
                { blankLine: "always", prev: ["multiline-const", "multiline-let"], next: "*" },
                { blankLine: "always", prev: "*", next: ["multiline-const", "multiline-let"] },
                { blankLine: "always", prev: ["block-like", "multiline-expression"], next: "*" },
                {
                    blankLine: "always",
                    prev: "*",
                    next: ["if", "for", "while", "try", "function", "multiline-expression"],
                },
                { blankLine: "always", prev: "*", next: "return" },
                {
                    blankLine: "any",
                    prev: ["singleline-const", "singleline-let"],
                    next: ["try", "return"],
                },
            ],
            "no-nested-ternary": "error",
            "one-var": ["error", "never"],
            curly: ["error", "all"],
        },
    },
    {
        files: ["public/sw.js"],
        languageOptions: {
            globals: {
                self: "readonly",
                caches: "readonly",
                location: "readonly",
                URL: "readonly",
                Response: "readonly",
            },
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
                    selector: "JSXAttribute[name.name='className'] Literal[value=/\\[[^\\]]+\\]/]",
                    message: "Define reusable sizes in ui components or theme tokens.",
                },
            ],
        },
    },
);
