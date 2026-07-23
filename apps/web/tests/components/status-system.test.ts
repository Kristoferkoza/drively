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

describe('badge mówi wersalikami jak etykieta', () => {
    it('baza używa roli text-label i kroju heading', () => {
        const base = badgeVariants({});
        assert.match(base, /font-heading/);
        assert.match(base, /text-label/);
        assert.match(base, /uppercase/);
        assert.match(base, /rounded-sm/);
        assert.doesNotMatch(base, /text-xs/);
    });

    it('warianty statusowe zachowują pary tło/tekst', () => {
        assert.match(badgeVariants({ variant: 'destructive' }), /danger-text/);
        assert.match(badgeVariants({ variant: 'pending' }), /info-text/);
    });
});
