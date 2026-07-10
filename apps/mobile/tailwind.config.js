/** @type {import('tailwindcss').Config} */
module.exports = {
    content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
    presets: [require('nativewind/preset')],
    theme: {
        // ponytail: using Tailwind's built-in palette (slate/red/white) for now.
        // Align brand tokens with apps/web when the shared design system lands.
        extend: {},
    },
    plugins: [],
};
