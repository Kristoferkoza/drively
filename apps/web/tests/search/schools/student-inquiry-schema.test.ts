import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { studentInquirySchema } from '@/components/school-profile/inquiry/schemas';

/**
 * L26-MKT-01: a learner asks one school a question without enrolling. The
 * ruling of 2026-07-31 is "minimum data, one contact channel", and the channel
 * rule is the only part of it a form can get wrong silently.
 */

const inquiry = (overrides: Record<string, string> = {}) => ({
    schoolUuid: '6bfbb1f5-6a3f-4c25-9c3c-7bd2a3d9f001',
    name: 'Ola',
    category: 'B',
    phone: '',
    email: '',
    message: '',
    ...overrides,
});

describe('studentInquirySchema', () => {
    it('accepts a phone number alone', () => {
        const result = studentInquirySchema.safeParse(
            inquiry({ phone: '+48 601 202 303' }),
        );

        assert.equal(result.success, true);
    });

    it('accepts an e-mail alone', () => {
        const result = studentInquirySchema.safeParse(
            inquiry({ email: 'ola@example.com' }),
        );

        assert.equal(result.success, true);
    });

    it('refuses an inquiry nobody can answer', () => {
        const result = studentInquirySchema.safeParse(inquiry());

        assert.equal(result.success, false);
        assert.equal(
            result.error?.issues[0]?.message,
            'Zostaw telefon albo e-mail, inaczej szkoła nie odpowie.',
        );
    });

    it('names the phone itself as too short, not the missing-channel rule (QA-DESIGN-057)', () => {
        const result = studentInquirySchema.safeParse(
            inquiry({ phone: '601' }),
        );

        assert.equal(result.success, false);
        assert.equal(
            result.error?.issues[0]?.message,
            'Numer telefonu jest za krótki.',
        );
    });

    it('keeps a short phone acceptable when an e-mail answers instead', () => {
        const result = studentInquirySchema.safeParse(
            inquiry({ phone: '601', email: 'ola@example.com' }),
        );

        assert.equal(result.success, true);
    });
});
