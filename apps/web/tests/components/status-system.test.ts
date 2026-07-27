import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    CheckCircle2,
    CircleXIcon,
    ClockIcon,
    TriangleAlertIcon,
} from 'lucide-react';

import { BADGE_VARIANT_ICON, badgeVariants } from '@/components/ui/badge';

// L26-DS-07: system statusów. Ten sam ton ma ten sam glif na web i mobile —
// strażnik pilnuje semantyki glifów (warning to trójkąt, nie „i" w kółku)
// i sygnalizacyjnej typografii badge'a (rola text-label, „Tablica").

describe('mapa glifów tonów statusowych', () => {
    it('każdy ton statusowy ma glif o właściwej semantyce', () => {
        assert.equal(BADGE_VARIANT_ICON.success, CheckCircle2);
        assert.equal(BADGE_VARIANT_ICON.warning, TriangleAlertIcon);
        assert.equal(BADGE_VARIANT_ICON.destructive, CircleXIcon);
        assert.equal(BADGE_VARIANT_ICON.pending, ClockIcon);
    });

    it('tony neutralne nie dostają glifu', () => {
        assert.equal(BADGE_VARIANT_ICON.default, undefined);
        assert.equal(BADGE_VARIANT_ICON.primary, undefined);
        assert.equal(BADGE_VARIANT_ICON.secondary, undefined);
    });
});

describe('badge mówi zdaniem, nie krzykiem', () => {
    it('baza ma 12 px, promień radius-md i nie krzyczy wersalikami', () => {
        const base = badgeVariants({});
        assert.match(base, /font-heading/);
        assert.match(base, /text-xs/);
        assert.match(base, /rounded-md/);
        // Audyt właściciela (Faza 7, uwaga 1): wersaliki na plakietkach
        // zostały odrzucone, a makiety partii 1-2 rysują je zdaniem.
        // Rola text-label z wersalikami zostaje przy etykietach sekcji.
        assert.doesNotMatch(base, /uppercase/);
        assert.doesNotMatch(base, /text-label/);
    });

    it('warianty statusowe zachowują pary tło/tekst', () => {
        assert.match(badgeVariants({ variant: 'destructive' }), /danger-text/);
        assert.match(badgeVariants({ variant: 'pending' }), /info-text/);
    });
});
