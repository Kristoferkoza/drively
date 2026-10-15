import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getCertificateStatus,
    getNearestCertificateStatus,
} from '@/app/(dashboard)/szkoly/[slug]/pracownicy/lib/certificate-status';

const NOW = new Date('2026-10-13T09:00:00Z');
const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
const untracked = {
    medicalExamValidUntil: null,
    psychologicalExamValidUntil: null,
    instructorLicenceValidUntil: null,
};

describe('staff roster certificate badge', () => {
    it('names the nearest tracked deadline and how soon it lapses', () => {
        assert.deepEqual(
            getNearestCertificateStatus(
                {
                    medicalExamValidUntil: day('2027-05-01'),
                    psychologicalExamValidUntil: null,
                    instructorLicenceValidUntil: day('2026-10-20'),
                },
                NOW,
            ),
            { label: 'Legitymacja za 7 dni', variant: 'warning' },
        );
    });

    it('marks a lapsed one ahead of anything later', () => {
        assert.deepEqual(
            getNearestCertificateStatus(
                {
                    ...untracked,
                    medicalExamValidUntil: day('2026-10-01'),
                    psychologicalExamValidUntil: day('2026-10-20'),
                },
                NOW,
            ),
            { label: 'Badania lekarskie po terminie', variant: 'destructive' },
        );
    });

    it('calls a member whose dates are all beyond a month current', () => {
        assert.deepEqual(
            getNearestCertificateStatus(
                {
                    ...untracked,
                    instructorLicenceValidUntil: day('2027-10-01'),
                },
                NOW,
            ),
            { label: 'Ważne', variant: 'success' },
        );
    });

    it('shows nothing for a member with no tracked date', () => {
        assert.equal(getNearestCertificateStatus(untracked, NOW), null);
    });

    it('keeps the card reading an empty date as untracked', () => {
        assert.equal(getCertificateStatus(null, NOW).label, 'Nieprowadzone');
    });
});
