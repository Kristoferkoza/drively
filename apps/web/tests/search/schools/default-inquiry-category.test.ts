import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { resolveDefaultInquiryCategory } from '@/components/school-profile/inquiry/default-category';

/**
 * QA-WEB-047: a school with more than one category must not have its inquiry
 * form silently preselect the first one, the way a native `<select>` would
 * without an empty option. Preselecting is only safe when there is exactly
 * one category to choose, which is also what the price list's category
 * picker (`CoursePricingSection.tsx`) already does for the same choice.
 */

describe('resolveDefaultInquiryCategory', () => {
    it('leaves the category unset when the school teaches more than one', () => {
        assert.equal(
            resolveDefaultInquiryCategory(['AM', 'A', 'B'], false),
            '',
        );
    });

    it('preselects the only category a school teaches', () => {
        assert.equal(resolveDefaultInquiryCategory(['B'], false), 'B');
    });

    it('leaves the category unset when the school has none', () => {
        assert.equal(resolveDefaultInquiryCategory([], false), '');
    });

    it('leaves the category unset for a waiting-list entry, even with one category', () => {
        assert.equal(resolveDefaultInquiryCategory(['B'], true), '');
    });

    it('leaves the category unset for a waiting-list entry with several categories', () => {
        assert.equal(resolveDefaultInquiryCategory(['AM', 'A', 'B'], true), '');
    });
});
