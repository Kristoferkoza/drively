const tokens = require('./src/theme/tokens.json');

// Semantic colors resolve through CSS variables so light/dark can swap at
// runtime (the channel triplets live in global.css; the raw hex the RN
// primitives pass to non-className props lives in src/theme/tokens.json). The
// `<alpha-value>` form keeps opacity utilities (e.g. bg-success/10) working.
const colorVars = Object.fromEntries(
    Object.keys(tokens.colors).map((key) => [
        key,
        `rgb(var(--color-${key}) / <alpha-value>)`,
    ]),
);

/** @type {import('tailwindcss').Config} */
module.exports = {
    content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
    presets: [require('nativewind/preset')],
    // Class strategy (not media): colorScheme defaults to the OS but stays
    // overridable by a manual toggle. See docs/development/mobile-buildout.md §2.
    darkMode: 'class',
    theme: {
        // Brand tokens mirror apps/web (transcribed hex -> src/theme/tokens.json,
        // the single source shared with the RN primitives). See docs/development/mobile-buildout.md §2.
        extend: {
            colors: colorVars,
            borderRadius: tokens.borderRadius,
            // Stated in px, not inherited. Tailwind's default spacing scale is
            // in rem, and nativewind/metro resolves rem against 14, so `p-6`
            // rendered at 21dp instead of 24 and the whole app sat on a rhythm
            // 12.5% tighter than anyone intended.
            spacing: tokens.spacing,
            fontSize: tokens.fontSize,
            fontFamily: tokens.fontFamily,
        },
    },
    plugins: [],
};
