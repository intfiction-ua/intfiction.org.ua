import js from '@eslint/js';
import globals from 'globals';
import react from 'eslint-plugin-react';

export default [
  {
    ignores: [ '.cache/**', 'public/**', 'node_modules/**', 'gatsby/awesome-pagination/**' ],
  },
  js.configs.recommended,
  react.configs.flat.recommended,
  {
    files: [ '**/*.{js,jsx,mjs}' ],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: { ...globals.browser, ...globals.node },
    },
    settings: { react: { version: '18.3' } }, // change to "detect" when eslint 10 is supported
    linterOptions: { reportUnusedDisableDirectives: 'off' },
    rules: {
      'array-bracket-spacing': [ 'error', 'always' ],
      'react/prop-types': 'off',
      'react/no-danger': 'off',
      'react/function-component-definition': [ 'error', { namedComponents: 'arrow-function' } ],
    },
  },
  {
    // CommonJS: Gatsby node APIs, local plugins, scripts, shared key lists
    files: [ '**/*.cjs', 'gatsby-*.js', 'gatsby/**/*.js', 'plugins/**/*.js', 'scripts/**/*.js', 'src/utils/games-keys.js', '.eslintrc.js' ],
    languageOptions: {
      sourceType: 'commonjs',
      globals: globals.node,
    },
  },
];
