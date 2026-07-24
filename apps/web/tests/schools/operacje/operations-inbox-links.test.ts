import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getOperationsInboxItemHref } from '@/app/(dashboard)/szkoly/[slug]/operacje/lib/operationsInboxSchemas';

// L26-OPS-01 s4: każdy z 6 typów spraw prowadzi do właściwego kontekstu;
// typ nieznany nie zgaduje trasy.
describe('getOperationsInboxItemHref', () => {
    const slug = 'warszawa-autowera';

    it('wpisy dokumentacyjne prowadzą do centrum dokumentacji', () => {
        for (const eventType of [
            'LESSON_DOCUMENTATION_MISSING',
            'LESSON_SIGNATURE_MISSING',
        ]) {
            assert.equal(
                getOperationsInboxItemHref({ eventType }, slug),
                '/szkoly/warszawa-autowera/lekcje/do-uzupelnienia',
            );
        }
    });

    it('rozliczenia, propozycje, egzaminy i pojazdy mają swoje konteksty', () => {
        assert.equal(
            getOperationsInboxItemHref(
                { eventType: 'LESSON_REQUIRES_SETTLEMENT' },
                slug,
            ),
            '/szkoly/warszawa-autowera/lekcje/rozliczenia',
        );
        assert.equal(
            getOperationsInboxItemHref(
                { eventType: 'INSTRUCTOR_PROPOSAL_PENDING' },
                slug,
            ),
            '/szkoly/warszawa-autowera/operacje/propozycje',
        );
        assert.equal(
            getOperationsInboxItemHref({ eventType: 'EXAM_UPCOMING' }, slug),
            '/szkoly/warszawa-autowera/kursanci',
        );
        assert.equal(
            getOperationsInboxItemHref(
                { eventType: 'VEHICLE_DOCUMENT_EXPIRING' },
                slug,
            ),
            '/szkoly/warszawa-autowera/pojazdy',
        );
    });

    it('nieznany typ nie zgaduje trasy', () => {
        assert.equal(
            getOperationsInboxItemHref({ eventType: 'FUTURE_TYPE' }, slug),
            null,
        );
    });
});
