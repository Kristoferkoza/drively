import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getDocumentationPageLinkLabel } from '@/app/(dashboard)/szkoly/[slug]/lekcje/nadchodzace/components/lesson-documentation/documentation-page-link';

const none = {
    canViewAuditLog: false,
    canCorrectOfficialEntry: false,
    canExportOfficialEntry: false,
};

describe('getDocumentationPageLinkLabel', () => {
    it('names all three sections for a reader who may open them all', () => {
        assert.equal(
            getDocumentationPageLinkLabel({
                canViewAuditLog: true,
                canCorrectOfficialEntry: true,
                canExportOfficialEntry: true,
            }),
            'Historia, korekty i wydruk',
        );
    });

    it('names only the printout for an export-only office role', () => {
        assert.equal(
            getDocumentationPageLinkLabel({
                ...none,
                canExportOfficialEntry: true,
            }),
            'Wydruk',
        );
    });

    it('joins two sections without a comma', () => {
        assert.equal(
            getDocumentationPageLinkLabel({
                ...none,
                canViewAuditLog: true,
                canExportOfficialEntry: true,
            }),
            'Historia i wydruk',
        );
    });

    it('offers no link to a reader who may open none of them', () => {
        assert.equal(getDocumentationPageLinkLabel(none), null);
    });
});
