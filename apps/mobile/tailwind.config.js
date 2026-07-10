const tokens = require('./src/theme/tokens.json');

/** @type {import('tailwindcss').Config} */
module.exports = {
    content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
    presets: [require('nativewind/preset')],
    theme: {
        // Brand tokens mirror apps/web (transcribed hex -> src/theme/tokens.json,
        // the single source shared with the RN primitives). See docs/development/mobile-buildout.md §2.
        extend: {
            colors: tokens.colors,
            borderRadius: tokens.borderRadius,
            fontSize: tokens.fontSize,
            fontFamily: tokens.fontFamily,
        },
    },
    plugins: [],
};
