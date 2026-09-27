import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { resolveDefaultInquiryCategory } from '@/components/school-profile/inquiry/default-category';

/**
 * With more than one category nothing is preselected, as a native `<select>` without an
 * empty option would do; one category is preselected, like the price list's picker.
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
