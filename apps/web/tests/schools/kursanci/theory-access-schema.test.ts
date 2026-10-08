import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { studentTheoryAccessFormSchema } from '@/app/(dashboard)/szkoly/[slug]/kursanci/lib/schemas/enrollment';
import { formatIsoDate } from '@/lib/formatters/date';

const DAY_MS = 24 * 60 * 60 * 1000;

const grantEndingOn = (offsetDays: number) =>
    studentTheoryAccessFormSchema.safeParse({
        schoolSlug: 'osk',
        courseUuid: 'course',
        expiresAt: formatIsoDate(new Date(Date.now() + offsetDays * DAY_MS)),
        reason: 'Kurs opłacony gotówką w biurze',
    });

describe('theory access form', () => {
    it('refuses an end that has already passed', () => {
        const result = grantEndingOn(-1);

        assert.equal(result.success, false);
        assert.equal(
            result.error?.issues[0]?.message,
            'Wybierz dzisiejszy albo późniejszy dzień.',
        );
    });

    it('accepts today, which runs until its end, and later days', () => {
        assert.equal(grantEndingOn(0).success, true);
        assert.equal(grantEndingOn(1).success, true);
    });
});
