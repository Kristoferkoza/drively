import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isDriverZoneRouteHidden } from '@/lib/feature-flags/driver-zone';

describe('isDriverZoneRouteHidden', () => {
    it('keeps the learner journey and approved materials visible', () => {
        for (const path of [
            '/strefa-kierowcy/droga-do-prawa-jazdy',
            '/strefa-kierowcy/preferencje',
            '/strefa-kierowcy/dla-mnie',
            '/strefa-kierowcy/formalnosci',
            '/strefa-kierowcy/egzamin',
            '/strefa-kierowcy/narzedzia',
            '/strefa-kierowcy/narzedzia/porownywarka-materialow',
            '/strefa-kierowcy/po-zdaniu',
            '/strefa-kierowcy/po-zdaniu/przypomnienia',
            '/strefa-kierowcy/materialy',
            '/strefa-kierowcy/materialy/zapisane',
            '/strefa-kierowcy/materialy/some-post-uuid',
        ]) {
            assert.equal(isDriverZoneRouteHidden(path), false, path);
        }
    });

    it('hides the hub and the rest of the module', () => {
        for (const path of [
            '/strefa-kierowcy',
            '/strefa-kierowcy/aktualnosci',
            '/strefa-kierowcy/aktualnosci/powiadomienia',
            '/strefa-kierowcy/kariera-kierowcy',
            '/strefa-kierowcy/kariera-kierowcy/kalkulator',
            '/strefa-kierowcy/praca',
            '/strefa-kierowcy/praca/zapisane',
            '/strefa-kierowcy/moderacja/oczekujace',
            '/strefa-kierowcy/moje-zgloszenia',
        ]) {
            assert.equal(isDriverZoneRouteHidden(path), true, path);
        }
    });

    it('hides material submission carved out of the visible materials segment', () => {
        assert.equal(
            isDriverZoneRouteHidden('/strefa-kierowcy/materialy/zglos'),
            true,
        );
    });

    it('ignores a trailing slash', () => {
        assert.equal(isDriverZoneRouteHidden('/strefa-kierowcy/'), true);
        assert.equal(isDriverZoneRouteHidden('/strefa-kierowcy/praca/'), true);
        assert.equal(
            isDriverZoneRouteHidden('/strefa-kierowcy/materialy/'),
            false,
        );
    });

    it('leaves routes outside the module untouched', () => {
        for (const path of [
            '/',
            '/strona-glowna',
            '/teoria',
            '/strefa-kierowcy-nietaka',
        ]) {
            assert.equal(isDriverZoneRouteHidden(path), false, path);
        }
    });
});
