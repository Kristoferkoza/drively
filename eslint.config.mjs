import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { FlatCompat } from '@eslint/eslintrc';
import js from '@eslint/js';
import security from 'eslint-plugin-security';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const compat = new FlatCompat({
    baseDirectory: __dirname,
    recommendedConfig: js.configs.recommended,
    allConfig: js.configs.all,
});

const restrictedTailwindFontWeights = [
    {
        selector:
            'Literal[value=/\\bfont-(thin|extralight|light|medium|semibold|extrabold|black)\\b/]',
        message:
            'Używaj tylko font-normal albo font-bold. Wyjątek: przyciski Google/Facebook.',
    },
    {
        selector:
            'TemplateElement[value.raw=/\\bfont-(thin|extralight|light|medium|semibold|extrabold|black)\\b/]',
        message:
            'Używaj tylko font-normal albo font-bold. Wyjątek: przyciski Google/Facebook.',
    },
];

const restrictedNativeSelectControls = [
    {
        selector: "JSXOpeningElement[name.name='select']",
        message:
            'Użyj SingleSelect, MultiSelect albo BoolSelect zamiast natywnego <select>.',
    },
];

const restrictedNativeDateTimeInputs = [
    {
        selector:
            "JSXOpeningElement[name.name='input'] > JSXAttribute[name.name='type'][value.value='date']",
        message:
            'Użyj wspólnego DatePicker zamiast natywnego input type="date".',
    },
    {
        selector:
            "JSXOpeningElement[name.name='input'] > JSXAttribute[name.name='type'][value.value='time']",
        message:
            'Użyj wspólnego TimeInput zamiast natywnego input type="time".',
    },
    {
        selector:
            "JSXOpeningElement[name.name='input'] > JSXAttribute[name.name='type'][value.value='datetime-local']",
        message:
            'Rozdziel datę i godzinę na DatePicker oraz TimeInput zamiast natywnego input type="datetime-local".',
    },
];

const restrictedZodStringFormats = [
    {
        selector:
            "CallExpression[callee.property.name=/^(email|url|uuid)$/][callee.object.callee.property.name='string'][callee.object.callee.object.name='z']",
        message:
            'W Zod v4 użyj top-level validatora, np. z.email(), z.url() albo z.uuid().',
    },
];

const eslintConfig = [
    {
        ignores: [
            '**/.next/**',
            '**/node_modules/**',
            '**/out/**',
            '**/dist/**',
            '**/coverage/**',
            'next-env.d.ts',
        ],
    },
    {
        linterOptions: {
            reportUnusedDisableDirectives: 'error',
        },
    },
    ...compat.config({
        extends: [
            'next/core-web-vitals',
            'next/typescript',
            'prettier',
            'plugin:jsx-a11y/recommended',
        ],
        rules: {
            eqeqeq: ['error', 'always', { null: 'ignore' }],
            'no-console': ['error', { allow: ['warn', 'error'] }],
            'no-debugger': ['error'],
            'object-shorthand': ['error', 'always'],
            'prefer-arrow-callback': ['error'],
            'prefer-const': ['error', { destructuring: 'all' }],
            'prefer-template': ['error'],
            '@typescript-eslint/consistent-type-imports': [
                'error',
                {
                    fixStyle: 'inline-type-imports',
                    prefer: 'type-imports',
                },
            ],
            '@typescript-eslint/no-explicit-any': ['error'],
            '@typescript-eslint/no-unused-vars': [
                'error',
                {
                    argsIgnorePattern: '^_',
                    caughtErrorsIgnorePattern: '^_',
                    varsIgnorePattern: '^_',
                },
            ],
            'no-restricted-syntax': [
                'error',
                ...restrictedNativeSelectControls,
                ...restrictedZodStringFormats,
            ],
        },
    }),
    {
        files: ['**/*.{ts,tsx}'],
        ignores: [
            'src/app/(auth)/logowanie/components/FacebookButton.tsx',
            'src/app/(auth)/logowanie/components/GoogleButton.tsx',
            'src/components/inputs/TimeInput.tsx',
        ],
        rules: {
            'no-restricted-syntax': [
                'error',
                ...restrictedTailwindFontWeights,
                ...restrictedNativeSelectControls,
                ...restrictedNativeDateTimeInputs,
                ...restrictedZodStringFormats,
            ],
        },
    },
    security.configs.recommended,
];

export default eslintConfig;
