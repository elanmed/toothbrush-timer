import js from "@eslint/js";
import globals from "globals";

const moddableGlobals = {
  Application: "readonly",
  Button: "readonly",
  Column: "readonly",
  Container: "readonly",
  Content: "readonly",
  Label: "readonly",
  Layout: "readonly",
  Line: "readonly",
  Port: "readonly",
  Row: "readonly",
  Skin: "readonly",
  Style: "readonly",
  Texture: "readonly",
  Timer: "readonly",
  Timers: "readonly",
  localStorage: "readonly",
  screen: "readonly",
  trace: "readonly",
};

const strictRules = {
  "consistent-return": "error",
  eqeqeq: ["error", "always"],
  "no-console": "error",
  "no-else-return": "error",
  "no-implicit-globals": "error",
  "no-param-reassign": ["error", { props: false }],
  "no-return-assign": "error",
  "no-shadow": "error",
  "no-shadow-restricted-names": "error",
  "no-throw-literal": "error",
  "no-unneeded-ternary": "error",
  "no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
  "no-var": "error",
  "prefer-const": "error",
};

export default [
  { ignores: ["deps/", "build/", ".lasso/", "node_modules/"] },
  js.configs.recommended,
  {
    files: ["**/*.js", "**/*.mjs"],
    languageOptions: { ecmaVersion: "latest", sourceType: "module" },
    rules: strictRules,
  },
  {
    files: ["src/**/*.js"],
    languageOptions: { globals: moddableGlobals },
  },
  {
    files: ["test/**/*.js"],
    languageOptions: { globals: globals.node },
  },
];
