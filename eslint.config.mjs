import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import unusedImports from "eslint-plugin-unused-imports";
import tailwindcss from "eslint-plugin-tailwindcss";
import prettier from "eslint-config-prettier";

export default defineConfig([
    ...nextVitals,
    ...nextTs,

    {
        plugins: {
            react,
            "react-hooks": reactHooks,
            "unused-imports": unusedImports,
            tailwindcss,
        },
        rules: {
            "react/react-in-jsx-scope": "off",

            "react-hooks/rules-of-hooks": "error",
            "react-hooks/exhaustive-deps": "warn",

            "unused-imports/no-unused-imports": "error",
            "unused-imports/no-unused-vars": [
                "warn",
                {
                    argsIgnorePattern: "^_",
                    varsIgnorePattern: "^_",
                },
            ],

            "tailwindcss/no-custom-classname": "off",
            "tailwindcss/classnames-order": "off",
        },
        settings: {
            react: {
                version: "detect",
            },
        },
    },

    prettier,

    globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);
