import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { signTileVariants } from '@/components/brand/SignTile';
import { cardVariants } from '@/components/ui/card';

// L26-DS-03: motyw sygnaturowy „Tablica". Strażnik pilnuje gramatyki karty
// (promień w głąb, zero cienia, marker z poświatą przez tokeny) i tego, że
// motyw świeci w dark zamiast przygasać. Ścieżka literalna względem cwd
// runnera (`apps/web`).
const globalsCss = readFileSync('src/app/globals.css', 'utf8');

describe('karta w gramatyce „Tablica"', () => {
    // Audyt właściciela (Faza 7, uwaga 2): promień 4 px czytał się jako
    // kwadrat i został odrzucony. Karta bierze token bazowy --radius-lg
    // (16 px), dokładnie tak, jak rysują ją zaakceptowane makiety.
    it('powierzchnia sekcji ma promień bazowy i żadnego cienia', () => {
        const base = cardVariants({});
        assert.match(base, /rounded-lg/);
        assert.doesNotMatch(base, /shadow-(?:sm|md|lg)/);
    });

    it('karta zagnieżdżona w karcie przestaje być kartą', () => {
        const base = cardVariants({});
        assert.match(base, /\[\[data-slot=card\]_&\]:rounded-none/);
        assert.match(base, /\[\[data-slot=card\]_&\]:bg-transparent/);
        assert.match(base, /\[\[data-slot=card\]_&\]:border-x-0/);
    });

    it('marker sekcji jest opt-in i niesie sam kolor z tokenu', () => {
        const marked = cardVariants({ marker: true });
        assert.match(marked, /before:bg-marker/);
        assert.doesNotMatch(cardVariants({}), /before:bg-marker/);
        // Decyzja właściciela 2026-07-27: żadnej poświaty wokół akcentu.
        assert.doesNotMatch(marked, /accent-glow/);
    });

    it('marker jest statyczny — zero animacji, reduced-motion bez znaczenia', () => {
        assert.doesNotMatch(cardVariants({ marker: true }), /animate/);
    });

    it('wariant interactive nie buduje hierarchii cieniem ani liftem', () => {
        const interactive = cardVariants({ variant: 'interactive' });
        assert.doesNotMatch(interactive, /shadow/);
        assert.doesNotMatch(interactive, /translate/);
    });
});

describe('SignTile — nośnik podświetlenia', () => {
    it('solid jest płaskim znakiem, bez poświaty i bez cienia', () => {
        const solid = signTileVariants({ variant: 'solid' });
        assert.match(solid, /bg-blue-600/);
        assert.doesNotMatch(solid, /accent-glow/);
        assert.doesNotMatch(solid, /shadow-/);
    });

    it('soft i onInk nie rozpraszają światła po ekranie', () => {
        assert.doesNotMatch(
            signTileVariants({ variant: 'soft' }),
            /accent-glow/,
        );
        assert.doesNotMatch(
            signTileVariants({ variant: 'onInk' }),
            /accent-glow/,
        );
    });

    it('kafel nie animuje się sam z siebie', () => {
        assert.doesNotMatch(signTileVariants({ variant: 'solid' }), /animate/);
    });
});

describe('tokeny motywu w globals.css', () => {
    it('marker istnieje w obu motywach i w dark jaśnieje do odcienia ADR', () => {
        assert.match(globalsCss, /--marker:\s*var\(--blue-600\)/);
        assert.match(globalsCss, /--marker:\s*oklch\(0\.68 0\.145 254\.4\)/);
    });

    it('poświaty nie ma w żadnym motywie ani w żadnym komponencie', () => {
        // Decyzja właściciela 2026-07-27: akcent niesie kolor i kontrast,
        // nie rozmyte światło. Token zniknął, więc żaden komponent nie ma
        // do czego się odwołać.
        assert.doesNotMatch(globalsCss, /--accent-glow/);
    });

    it('marker jest zmapowany na kolor Tailwinda (bg-marker)', () => {
        assert.match(globalsCss, /--color-marker:\s*var\(--marker\)/);
    });
});
