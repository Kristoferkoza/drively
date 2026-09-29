import path from 'node:path';
import { fileURLToPath } from 'node:url';

import comments from '@eslint-community/eslint-plugin-eslint-comments/configs';
import js from '@eslint/js';
import next from '@next/eslint-plugin-next';
import prettier from 'eslint-config-prettier';
import tailwindcss from 'eslint-plugin-better-tailwindcss';
import jsxA11y from 'eslint-plugin-jsx-a11y-x';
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

// Matches the shared <Input> wrapper too: it forwards `type` verbatim, and a date
// field once slipped past a selector that checked only the lowercase tag.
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

// One name per file kind, so a module is found by the spelling it is imported by:
// components PascalCase, everything else kebab-case, `lib/` roles under fixed names.
// Next's route files and `*.module.css` keep their own conventions.
const NEXT_ROUTE_FILES = new Set([
    'default',
    'error',
    'global-error',
    'icon',
    'layout',
    'loading',
    'manifest',
    'not-found',
    'opengraph-image',
    'page',
    'robots',
    'route',
    'sitemap',
    'template',
]);
const KEBAB_CASE = /^[a-z0-9][a-z0-9-]*$/;
const isKebabCase = (value) =>
    KEBAB_CASE.test(value) && !value.includes('--') && !value.endsWith('-');
const PASCAL_CASE = /^[A-Z][A-Za-z0-9]*$/;
const LIB_ROLE_NAMES = new Set(['schemas', 'actions', 'api', 'searchParams']);

const fileNameRule = {
    meta: {
        type: 'problem',
        docs: {
            description:
                'Komponenty PascalCase, wszystko inne kebab-case, role modułu w lib/ pod stałymi nazwami.',
        },
        schema: [],
        messages: {
            kebab: 'Nazwa pliku "{{name}}" ma być kebab-case (komponent .tsx: PascalCase).',
            libRole:
                'Plik "{{name}}" w lib/ ma jedną z nazw: schemas.ts, actions.ts, api.ts, searchParams.ts, albo leży w katalogu schemas/, actions/ lub api/.',
        },
    },
    create(context) {
        const filename = context.filename.split(path.sep).join('/');
        const base = path.posix.basename(filename);
        const name = base.replace(
            /(\.(test|spec|stories|d|config))?\.(tsx?|mjs|cjs|js|jsx)$/,
            '',
        );
        const ext = base.slice(name.length);
        const directory = path.posix.dirname(filename);
        const report = (messageId) =>
            context.report({
                loc: { line: 1, column: 0 },
                messageId,
                data: { name: base },
            });
        return {
            Program() {
                if (
                    name === base ||
                    NEXT_ROUTE_FILES.has(name) ||
                    /^\[.*\]$/.test(name)
                ) {
                    return;
                }
                const isComponent =
                    ext.startsWith('.tsx') && PASCAL_CASE.test(name);
                const inLib = /\/lib(\/|$)/.test(directory);
                const inRoleDir = /\/(schemas|actions|api)$/.test(directory);
                if (LIB_ROLE_NAMES.has(name)) {
                    return;
                }
                if (
                    inLib &&
                    !inRoleDir &&
                    /(schemas|actions|search-?params)$/i.test(name)
                ) {
                    report('libRole');
                    return;
                }
                if (!isComponent && !isKebabCase(name)) {
                    report('kebab');
                }
            },
        };
    },
};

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

    comments.recommended,

    // Next.js rules without eslint-config-next, whose bundled react and jsx-a11y plugins
    // have no eslint 10 release; typescript-eslint provides the TS rules below.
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

    // The maintained fork: eslint-plugin-jsx-a11y has no eslint 10 release.
    {
        ...jsxA11y.configs.recommended,
        files: ['**/*.{jsx,tsx}'],
        rules: {
            ...jsxA11y.configs.recommended.rules,
            // Off until their current violations are fixed.
            'jsx-a11y-x/alt-text': 'off',
            'jsx-a11y-x/click-events-have-key-events': 'off',
            'jsx-a11y-x/no-autofocus': 'off',
            'jsx-a11y-x/no-noninteractive-element-interactions': 'off',
            'jsx-a11y-x/no-noninteractive-tabindex': 'off',
            'jsx-a11y-x/no-static-element-interactions': 'off',
        },
    },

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
        files: ['**/*.{js,jsx,mjs,cjs,ts,tsx}'],
        ignores: ['**/*.module.css'],
        plugins: { local: { rules: { 'file-name': fileNameRule } } },
        rules: { 'local/file-name': 'error' },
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
            'src/app/(auth)/logowanie/components/social-login-button-styles.ts',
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
