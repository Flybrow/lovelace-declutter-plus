import js from "@eslint/js";
import globals from "globals";

const rules = {
  "no-empty": "off",
  "no-unused-vars": ["error", { args: "all", argsIgnorePattern: "^_", caughtErrors: "none" }],
  eqeqeq: "error",
  "no-shadow": "error",
  "no-unmodified-loop-condition": "error",
  "array-callback-return": "error",
  "no-self-compare": "error"
};

export default [
  { ignores: ["**/node_modules/**", "**/.cache/**"] },
  js.configs.recommended,
  {
    files: ["declutter-plus.js"],
    languageOptions: { ecmaVersion: 2022, sourceType: "script", globals: globals.browser },
    rules: Object.assign({ "no-promise-executor-return": "error" }, rules)
  },
  {
    files: ["tests/**/*.js"],
    languageOptions: { ecmaVersion: 2023, sourceType: "commonjs", globals: globals.node },
    rules
  },
  {
    files: ["tests/browser/driver.js"], // une de ses fonctions s'exécute dans la page
    languageOptions: { globals: globals.browser }
  }
];
