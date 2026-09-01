import tokens from './tokens.json';

describe('spacing scale', () => {
    it('is declared in px so it does not depend on the rem base', () => {
        // nativewind/metro defaults inlineRem to 14, so a rem-based scale
        // silently renders at 0.875x the intended size.
        for (const [step, value] of Object.entries(tokens.spacing)) {
            expect(`${step}: ${value}`).toMatch(/: -?\d+px$/);
        }
    });

    it('keeps the 4dp grid on the integer steps', () => {
        expect(tokens.spacing['1']).toBe('4px');
        expect(tokens.spacing['2']).toBe('8px');
        expect(tokens.spacing['4']).toBe('16px');
        expect(tokens.spacing['6']).toBe('24px');
    });

    it('covers every step Tailwind would otherwise resolve against rem', () => {
        // `spacing` sits under `theme.extend`, which MERGES with Tailwind's
        // default scale rather than replacing it. Any step missing here still
        // resolves through nativewind's rem = 14 and comes out 12.5% short
        // while reading as compliant: `h-11` looked like the 44dp touch floor
        // and measured 38.5dp on two real buttons.
        const spacing = tokens.spacing as Record<string, string | undefined>;
        for (const step of [
            9, 11, 14, 24, 28, 32, 36, 40, 44, 48, 56, 64, 96,
        ]) {
            expect(spacing[String(step)]).toBe(`${step * 4}px`);
        }
    });

    it('puts the touch floor exactly on the step that names it', () => {
        expect(tokens.spacing['11']).toBe('44px');
    });
});

describe('type scale roles', () => {
    // JSON widens every entry to `(string | object)[]`, which does not overlap
    // with the tuple shape Tailwind actually expects, so the cast goes through
    // `unknown` rather than pretending the two types are compatible.
    const leading = (role: string) => {
        const [size, meta] = (tokens.fontSize as Record<string, unknown>)[
            role
        ] as [string, { lineHeight: string }];
        return parseInt(meta.lineHeight, 10) / parseInt(size, 10);
    };

    it('names a role for every job on a 390dp screen', () => {
        for (const role of [
            'display',
            'title',
            'section',
            'body',
            'dense',
            'caption',
            'label',
        ]) {
            expect(
                (tokens.fontSize as Record<string, unknown>)[role],
            ).toBeDefined();
        }
    });

    it('gives prose a comfortable leading and data a tight one', () => {
        expect(leading('body')).toBeCloseTo(1.5, 1);
        expect(leading('dense')).toBeLessThan(1.4);
    });

    it('stops display type from carrying prose leading', () => {
        // 32px at 1.5 is 48px, which is what made the old headings float.
        expect(leading('display')).toBeLessThan(1.25);
    });
});
