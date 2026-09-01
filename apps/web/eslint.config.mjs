import path from 'node:path';
import { fileURLToPath } from 'node:url';

import comments from '@eslint-community/eslint-plugin-eslint-comments';
import js from '@eslint/js';
import next from '@next/eslint-plugin-next';
import prettier from 'eslint-config-prettier';
import tailwindcss from 'eslint-plugin-better-tailwindcss';
import reactHooks from 'eslint-plugin-react-hooks';
import security from 'eslint-plugin-security';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const customTailwindClassIgnorePatterns = [
    '^animate-landing-in(?:-d[1-3])?$',
    '^custom-scrollbar$',
    '^focus-ring$',
    '^h-safe-area-inset-bottom$',
    '^has-\\[\\[data-slot=input-group-control\\]:focus-visible\\]:focus-ring$',
    '^lesson-documentation-print-(?:actions|page-document|root)$',
    '^print-(?:header|note|row|rows|section)$',
    '^group-data-\\[variant=line\\]/tabs-list:$',
    '^data-\\[side=(?:bottom|left|right|top)\\]:slide-in-from-(?:top|right|left|bottom)-1\\.5$',
];

const restrictedExportAllDeclarations = [
    {
        selector: 'ExportAllDeclaration',
        message:
            'Nie używaj export * w plikach projektu. Eksportuj jawnie nazwy z modułu, żeby barrel był czytelny i bezpieczny przy refaktorach.',
    },
];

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

// Matches both the literal <input> tag and the shared <Input> wrapper: the
// wrapper forwards `type` verbatim, so a restricted value passed through it
// is exactly as native as writing <input> directly, and once slipped through
// undetected (a real declaration-form date field) because the selector only
// checked the lowercase tag name.
const restrictedNativeChoiceInputs = [
    {
        selector:
            "JSXOpeningElement[name.name=/^(input|Input)$/] > JSXAttribute[name.name='type'][value.value='checkbox']",
        message:
            'Użyj wspólnego Checkbox zamiast natywnego input type="checkbox".',
    },
    {
        selector:
            "JSXOpeningElement[name.name=/^(input|Input)$/] > JSXAttribute[name.name='type'][value.value='radio']",
        message: 'Użyj wspólnego Radio zamiast natywnego input type="radio".',
    },
];

const restrictedNativeDateTimeInputs = [
    {
        selector:
            "JSXOpeningElement[name.name=/^(input|Input)$/] > JSXAttribute[name.name='type'][value.value='date']",
        message:
            'Użyj wspólnego DatePicker zamiast natywnego input type="date".',
    },
    {
        selector:
            "JSXOpeningElement[name.name=/^(input|Input)$/] > JSXAttribute[name.name='type'][value.value='time']",
        message:
            'Użyj wspólnego TimeInput zamiast natywnego input type="time".',
    },
    {
        selector:
            "JSXOpeningElement[name.name=/^(input|Input)$/] > JSXAttribute[name.name='type'][value.value='datetime-local']",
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

export default defineConfig([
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
        ...js.configs.recommended,
        files: ['**/*.{js,jsx,mjs,cjs}'],
        languageOptions: {
            globals: {
                process: 'readonly',
            },
        },
    },

    {
        plugins: {
            '@eslint-community/eslint-comments': comments,
        },
        rules: {
            '@eslint-community/eslint-comments/disable-enable-pair': 'error',
            '@eslint-community/eslint-comments/no-aggregating-enable': 'error',
            '@eslint-community/eslint-comments/no-duplicate-disable': 'error',
            '@eslint-community/eslint-comments/no-unlimited-disable': 'error',
            '@eslint-community/eslint-comments/no-unused-enable': 'error',
        },
    },

    // Next.js rules, previously provided by eslint-config-next/core-web-vitals.
    // eslint-config-next was dropped for eslint 10: its bundled eslint-plugin-react
    // and jsx-a11y have no eslint-10-compatible release. We keep the Next rules and
    // react-hooks directly; typescript-eslint provides the TS rules below.
    {
        name: 'next/rules',
        plugins: { '@next/next': next },
        rules: {
            ...next.configs.recommended.rules,
            ...next.configs['core-web-vitals'].rules,
        },
    },

    ...tseslint.configs.recommended,

    reactHooks.configs.flat.recommended,

    {
        files: ['**/*.{js,jsx,ts,tsx}'],
        plugins: {
            'better-tailwindcss': tailwindcss,
        },
        settings: {
            'better-tailwindcss': {
                detectComponentClasses: true,
                entryPoint: 'src/app/globals.css',
                tsconfig: 'tsconfig.json',
            },
        },
        rules: {
            ...tailwindcss.configs.correctness.rules,
            'better-tailwindcss/no-unknown-classes': [
                'error',
                {
                    detectComponentClasses: true,
                    ignore: customTailwindClassIgnorePatterns,
                },
            ],
        },
    },

    {
        linterOptions: {
            reportUnusedDisableDirectives: 'error',
        },
    },

    {
        files: ['**/*.{js,jsx,ts,tsx}'],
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
                ...restrictedExportAllDeclarations,
                ...restrictedNativeSelectControls,
                ...restrictedZodStringFormats,
            ],
        },
    },

    {
        files: ['**/*.{ts,tsx}'],
        ignores: [
            'src/app/(auth)/logowanie/components/FacebookButton.tsx',
            'src/app/(auth)/logowanie/components/GoogleButton.tsx',
            'src/app/(auth)/logowanie/components/socialLoginButtonStyles.ts',
            'src/components/inputs/TimeInput.tsx',
        ],
        languageOptions: {
            parser: tseslint.parser,
            parserOptions: {
                projectService: {
                    allowDefaultProject: ['next.config.ts'],
                },
                tsconfigRootDir: __dirname,
            },
        },
        rules: {
            '@typescript-eslint/consistent-type-exports': [
                'error',
                {
                    fixMixedExportsWithInlineTypeSpecifier: true,
                },
            ],
            '@typescript-eslint/no-floating-promises': [
                'error',
                {
                    ignoreVoid: true,
                },
            ],
            '@typescript-eslint/no-misused-promises': [
                'error',
                {
                    checksVoidReturn: {
                        attributes: false,
                    },
                },
            ],
            '@typescript-eslint/no-unnecessary-type-assertion': ['error'],
            '@typescript-eslint/switch-exhaustiveness-check': ['error'],
            '@typescript-eslint/restrict-template-expressions': [
                'error',
                {
                    allowNumber: true,
                    allowBoolean: true,
                    allowNullish: true,
                },
            ],
            'no-restricted-syntax': [
                'error',
                ...restrictedExportAllDeclarations,
                ...restrictedTailwindFontWeights,
                ...restrictedNativeSelectControls,
                ...restrictedNativeChoiceInputs,
                ...restrictedNativeDateTimeInputs,
                ...restrictedZodStringFormats,
            ],
        },
    },

    {
        files: ['**/*.{test,spec}.{ts,tsx}', '**/__tests__/**/*.{ts,tsx}'],
        rules: {
            '@typescript-eslint/no-floating-promises': 'off',
        },
    },

    {
        plugins: {
            security,
        },
        rules: {
            ...security.configs.recommended.rules,
        },
    },

    prettier,
]);
