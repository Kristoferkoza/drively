import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { rawAuthorityAnnualReportSchema } from '@/app/(dashboard)/szkoly/[slug]/operacje/zgloszenia/authority-report-schemas';
import { formatDate } from '@/lib/formatters/date';

// The deadline is a date, so the card names the year it falls in, not just "31 stycznia".
describe('authority annual report schema', () => {
    it('reads the deadline as a date and the years to choose from', () => {
        const report = rawAuthorityAnnualReportSchema.parse({
            school_name: 'OSK Test',
            generated_at: '2026-10-15T08:00:00Z',
            report_version: 'Wzór: zgłoszenie do starosty',
            legal_basis: 'art. 27 ust. 1 pkt 6 ustawy o kierujących pojazdami',
            year: 2025,
            deadline: '2026-01-31',
            available_years: [2026, 2025],
            categories: [],
            started_total: 0,
            closed_total: 0,
        });

        assert.equal(formatDate(report.deadline), '31.01.2026');
        assert.deepEqual(report.availableYears, [2026, 2025]);
    });
});
