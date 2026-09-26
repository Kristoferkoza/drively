/* eslint-disable security/detect-object-injection -- the test only reads and writes process.env under the two local constant keys. */
import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';

import {
    isRouteDisabled,
    moduleForRoute,
} from '@/lib/feature-flags/module-routes';

const MARKETPLACE_VAR = 'NEXT_PUBLIC_FEATURE_MARKETPLACE';
const DRIVER_ZONE_VAR = 'NEXT_PUBLIC_FEATURE_DRIVER_ZONE';
const ORIGINAL = {
    [MARKETPLACE_VAR]: process.env[MARKETPLACE_VAR],
    [DRIVER_ZONE_VAR]: process.env[DRIVER_ZONE_VAR],
};

afterEach(() => {
    for (const [name, value] of Object.entries(ORIGINAL)) {
        if (value === undefined) delete process.env[name];
        else process.env[name] = value;
    }
});

describe('moduleForRoute', () => {
    it('hands the catalogue, the in-app search and the funnel beacon to marketplace', () => {
        for (const path of [
            '/szkoly-jazdy',
            '/szkoly-jazdy/',
            '/szkoly-jazdy/warszawa',
            '/szkoly-jazdy/warszawa/warszawa-autowera/kursy/some-uuid',
            '/wyszukiwarka',
            '/wyszukiwarka/wybierz-kategorie',
            '/wyszukiwarka/szkoly?kategoria=B',
            '/wyszukiwarka/kursy/some-uuid/platnosc/sukces',
            '/api/funnel',
            '/platnosci/cennik',
            '/platnosci/cennik#teoria',
            '/platnosci/2f1b7d0c-9f6d-4a3f-9b2f-0d4a1c8e5b11',
            '/szkoly/warszawa-autowera/finanse/rozliczenia',
            '/szkoly/osk-krakow/finanse/rozliczenia?okres=2026-09',
        ]) {
            assert.equal(moduleForRoute(path), 'marketplace', path);
        }
    });

    it('keeps the back-office payment surfaces on, inside the tree that went off', () => {
        for (const path of [
            '/platnosci/operacje',
            '/platnosci/reklamacje',
            '/platnosci/reklamacje?status=OPEN',
            '/profil/platnosci',
        ]) {
            assert.equal(moduleForRoute(path), null, path);
        }
    });

    it('hands both halves of the driver zone and the editorial queue to driverZone', () => {
        for (const path of [
            '/strefa-kierowcy',
            '/strefa-kierowcy/droga-do-prawa-jazdy/przed-kursem',
            '/strefa-kierowcy/po-zdaniu/szkolenie-po-12-punktach',
            '/strefa-kierowcy/materialy/zapisane',
            '/strefa-kierowcy/moderacja/oczekujace',
            '/redakcja/zgloszenia',
        ]) {
            assert.equal(moduleForRoute(path), 'driverZone', path);
        }
    });

    it('leaves every other route alone, including look-alike neighbours', () => {
        for (const path of [
            '/',
            '/dla-szkol-jazdy',
            '/egzamin-teoretyczny',
            '/regulamin',
            '/strona-glowna',
            '/szkoly',
            '/szkoly/warszawa-autowera/kursanci',
            '/szkoly/warszawa-autowera/finanse',
            '/szkoly/warszawa-autowera/finanse/platnosci',
            '/szkoly/warszawa-autowera/finanse/instruktorzy',
            '/szkoly/warszawa-autowera/lekcje/rozliczenia',
            '/szkoly/warszawa-autowera/operacje/rozliczenia',
            '/szkoly/finanse/rozliczenia',
            '/szkoly-jazdy-nietaka',
            '/strefa-kierowcy-nietaka',
            '/teoria',
            '/api/funnel-x',
        ]) {
            assert.equal(moduleForRoute(path), null, path);
        }
    });
});

describe('isRouteDisabled', () => {
    it('switches both trees off while nothing enables them', () => {
        delete process.env[MARKETPLACE_VAR];
        delete process.env[DRIVER_ZONE_VAR];

        assert.equal(isRouteDisabled('/szkoly-jazdy'), true);
        assert.equal(isRouteDisabled('/strefa-kierowcy'), true);
        assert.equal(isRouteDisabled('/platnosci/cennik'), true);
        assert.equal(
            isRouteDisabled('/szkoly/osk-krakow/finanse/rozliczenia'),
            true,
        );
        assert.equal(isRouteDisabled('/szkoly/osk-krakow/finanse'), false);
        assert.equal(isRouteDisabled('/platnosci/reklamacje'), false);
        assert.equal(isRouteDisabled('/dla-szkol-jazdy'), false);
    });

    it('follows each flag separately', () => {
        process.env[MARKETPLACE_VAR] = 'true';
        delete process.env[DRIVER_ZONE_VAR];
        assert.equal(isRouteDisabled('/wyszukiwarka/szkoly'), false);
        assert.equal(isRouteDisabled('/strefa-kierowcy/egzamin'), true);

        delete process.env[MARKETPLACE_VAR];
        process.env[DRIVER_ZONE_VAR] = '1';
        assert.equal(isRouteDisabled('/wyszukiwarka/szkoly'), true);
        assert.equal(isRouteDisabled('/strefa-kierowcy/egzamin'), false);
    });
});
/* eslint-enable security/detect-object-injection */
