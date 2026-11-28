export default [
  {
    ignores: ["dist/**", "node_modules/**", ".qa-tests.mjs"],
  },
  {
    files: ["src/**/*.{js,jsx}", "vite.config.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: {
        window: "readonly",
        document: "readonly",
        setTimeout: "readonly",
        clearTimeout: "readonly",
      },
    },
    rules: {
      "no-undef": "error",
      "no-unreachable": "error",
      "no-dupe-keys": "error",
      "no-duplicate-case": "error",
      "no-constant-condition": "error",
      "no-debugger": "error",
      "valid-typeof": "error",
      "no-unexpected-multiline": "error",
    },
  },
];
