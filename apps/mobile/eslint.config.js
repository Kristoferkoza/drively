// https://docs.expo.dev/guides/using-eslint/
/* global __dirname */
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const tseslint = require('typescript-eslint');

module.exports = defineConfig([
    expoConfig,
    {
        ignores: ['dist/*', '.expo/*', 'coverage/*'],
    },
    {
        rules: {
            eqeqeq: ['error', 'always', { null: 'ignore' }],
            'no-console': ['error', { allow: ['warn', 'error'] }],
            'object-shorthand': ['error', 'always'],
            'prefer-const': ['error', { destructuring: 'all' }],
            'prefer-template': ['error'],
            'no-restricted-syntax': [
                'error',
                {
                    selector: 'ExportAllDeclaration',
                    message:
                        'Nie używaj export * w plikach projektu. Eksportuj jawnie nazwy z modułu.',
                },
            ],
        },
    },
    {
        files: ['**/*.{ts,tsx}'],
        languageOptions: {
            parser: tseslint.parser,
            parserOptions: {
                projectService: true,
                tsconfigRootDir: __dirname,
            },
        },
        rules: {
            '@typescript-eslint/await-thenable': 'error',
            '@typescript-eslint/consistent-type-imports': [
                'error',
                { fixStyle: 'inline-type-imports', prefer: 'type-imports' },
            ],
            '@typescript-eslint/no-deprecated': 'error',
            '@typescript-eslint/no-explicit-any': 'error',
            '@typescript-eslint/no-floating-promises': [
                'error',
                {
                    // Resolves even when a refetch fails (throwOnError is off), so it cannot hide an error.
                    allowForKnownSafeCalls: [
                        {
                            from: 'package',
                            name: 'invalidateQueries',
                            package: '@tanstack/query-core',
                        },
                    ],
                },
            ],
            '@typescript-eslint/no-unnecessary-type-assertion': 'error',
            '@typescript-eslint/no-unsafe-argument': 'error',
            '@typescript-eslint/no-unsafe-assignment': 'error',
            '@typescript-eslint/no-unsafe-call': 'error',
            '@typescript-eslint/no-unsafe-member-access': 'error',
            '@typescript-eslint/no-unsafe-return': 'error',
            '@typescript-eslint/require-await': 'error',
            '@typescript-eslint/no-base-to-string': 'error',
            '@typescript-eslint/no-misused-promises': [
                'error',
                { checksVoidReturn: { attributes: false } },
            ],
            '@typescript-eslint/only-throw-error': 'error',
            '@typescript-eslint/switch-exhaustiveness-check': 'error',
        },
    },
    {
        files: [
            '**/*.test.{ts,tsx}',
            '**/__tests__/**/*.{ts,tsx}',
            'jest.setup.ts',
            'src/test/**',
        ],
        rules: {
            // Fakes satisfy async signatures without anything to await.
            '@typescript-eslint/require-await': 'off',
        },
    },
]);
