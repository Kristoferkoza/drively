import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

import { legalRoutes } from '@/lib/routes/legal';

// The checkout asked buyers to accept `/warunki-kursu` for months while no such
// page existed, so the consent linked to a 404 on the only path money flows
// through (L26-OPER-02). Nothing caught it because the href was a string
// literal. This test is the cheap half of the fix: the registry is the only
// place a legal document is named, and every name here has to have a page.
// The e2e counterpart clicks the links as rendered.

const LANDING_DIR = path.join(process.cwd(), 'src', 'app', '(landing)');

describe('legalRoutes', () => {
    it('points every legal document at a page that exists', () => {
        for (const [name, route] of Object.entries(legalRoutes)) {
            const segment = route.format().replace(/^\//, '');

            assert.ok(
                segment && !segment.includes('/'),
                `${name}: legal documents are single segments under (landing), got "${route.format()}"`,
            );
            assert.ok(
                // eslint-disable-next-line security/detect-non-literal-fs-filename -- segment comes from the route registry, a compile-time constant, never from a request
                existsSync(path.join(LANDING_DIR, segment, 'page.tsx')),
                `${name}: no page behind ${route.format()} - a consent cannot link to it`,
            );
        }
    });

    it('keeps the Polish URL segments the documents are linked by', () => {
        assert.equal(legalRoutes.terms.format(), '/regulamin');
        assert.equal(legalRoutes.privacy.format(), '/polityka-prywatnosci');
        assert.equal(legalRoutes.courseTerms.format(), '/warunki-kursu');
        assert.equal(legalRoutes.refunds.format(), '/polityka-zwrotow');
        assert.equal(legalRoutes.accountDeletion.format(), '/usuniecie-konta');
        assert.equal(legalRoutes.openSourceLicenses.format(), '/licencje');
    });
});
