import tokens from './tokens.json';

/**
 * DESIGN.md section 10 asks for WCAG AA, and section 5 makes colour a status
 * signal rather than decoration. A signal nobody can read is worse than no
 * signal, so the palette is measured rather than eyeballed: the light `warning`
 * shipped at 2.30:1 on the app background, which is half the floor, and the
 * calendar was about to use it for the one state a learner is waiting on.
 */
const channel = (value: number): number => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

const luminance = (hex: string): number => {
    const n = parseInt(hex.slice(1), 16);
    return (
        0.2126 * channel((n >> 16) & 255) +
        0.7152 * channel((n >> 8) & 255) +
        0.0722 * channel(n & 255)
    );
};

const contrast = (a: string, b: string): number => {
    const [lighter, darker] = [luminance(a), luminance(b)].sort(
        (x, y) => y - x,
    );
    return (lighter + 0.05) / (darker + 0.05);
};

// Text over the surface it is actually drawn on. 4.5 is the AA floor for body
// text; nothing in this app renders a status at WCAG "large" size.
const PAIRS: [keyof typeof tokens.colors, keyof typeof tokens.colors][] = [
    ['warning', 'background'],
    ['warning', 'card'],
    ['warning', 'warning-bg'],
    ['destructive', 'background'],
    ['destructive', 'card'],
    ['success', 'background'],
    ['success', 'card'],
    ['info', 'background'],
    ['muted-foreground', 'background'],
    ['muted-foreground', 'card'],
    ['foreground', 'background'],
    ['primary-foreground', 'primary'],
];

describe('theme contrast', () => {
    it.each(PAIRS)('light %s on %s meets AA', (fg, bg) => {
        expect(
            contrast(tokens.colors[fg], tokens.colors[bg]),
        ).toBeGreaterThanOrEqual(4.5);
    });

    it.each(PAIRS)('dark %s on %s meets AA', (fg, bg) => {
        expect(
            contrast(tokens.colorsDark[fg], tokens.colorsDark[bg]),
        ).toBeGreaterThanOrEqual(4.5);
    });

    it('measures a known pair, so the maths itself is checked', () => {
        // Black on white is 21:1 by definition.
        expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
    });

    // `primary` is a fill first: white `primary-foreground` sits on it, so it
    // cannot be lightened for dark mode without breaking the other half. As an
    // indicator (a marker bar, a selected tab's underline) it only owes WCAG
    // 1.4.11's 3:1, and it clears that.
    it('keeps dark primary usable as an indicator', () => {
        expect(
            contrast(tokens.colorsDark.primary, tokens.colorsDark.background),
        ).toBeGreaterThanOrEqual(3);
    });

    // `link` is the other half of that split: the brand blue when it is a word
    // somebody reads rather than a surface. Dark `primary` measured 3.01:1 on
    // the card, and the redesign put it under nine action words, a phone
    // number and an e-mail address, so the faintest thing in those rows was the
    // one part of them worth tapping.
    it.each([
        ['light', tokens.colors],
        ['dark', tokens.colorsDark],
    ])('clears the AA text floor for %s link', (_scheme, palette) => {
        for (const surface of ['background', 'card'] as const) {
            expect(contrast(palette.link, palette[surface])).toBeGreaterThan(
                4.5,
            );
        }
    });

    // And the case that stops `link` being swapped in everywhere: the plate
    // reverses the pair, brand blue on white, where a lighter blue would drop
    // to about 2.6:1. `primary` is correct there and `link` would not be.
    it('keeps the brand blue readable on the plate, in both schemes', () => {
        for (const palette of [tokens.colors, tokens.colorsDark]) {
            expect(
                contrast(palette.primary, palette['primary-foreground']),
            ).toBeGreaterThan(4.5);
        }
    });
});
