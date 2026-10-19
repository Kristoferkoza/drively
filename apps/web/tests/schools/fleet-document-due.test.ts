import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatDocumentDue } from '@/app/(dashboard)/szkoly/[slug]/analityka/fleet-document-due';

describe('a fleet document due date', () => {
    it('names the date before the days left', () => {
        assert.equal(
            formatDocumentDue({
                validUntil: new Date('2026-10-16'),
                daysLeft: 13,
            }),
            'do 16.10.2026 (zostało 13 dni)',
        );
    });

    it('keeps the date of a document that already lapsed', () => {
        assert.equal(
            formatDocumentDue({
                validUntil: new Date('2026-10-14'),
                daysLeft: -2,
            }),
            'do 14.10.2026 (2 dni po terminie)',
        );
    });
});
