import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { personalListLoginRedirectHref } from '@/app/(public)/strefa-kierowcy/components/personal-list-redirect';

describe('personalListLoginRedirectHref (QA-DESIGN-053)', () => {
    it('sends a guest requesting the saved list back to sign in, with a way back to it', () => {
        const href = personalListLoginRedirectHref({
            viewer: null,
            isMaterialCatalogue: true,
            requestedList: 'zapisane',
        });

        assert.equal(
            href,
            '/logowanie?next=%2Fstrefa-kierowcy%2Fmaterialy%3Flista%3Dzapisane',
        );
    });

    it('sends a guest requesting the completed list back to sign in too', () => {
        const href = personalListLoginRedirectHref({
            viewer: null,
            isMaterialCatalogue: true,
            requestedList: 'przerobione',
        });

        assert.equal(
            href,
            '/logowanie?next=%2Fstrefa-kierowcy%2Fmaterialy%3Flista%3Dprzerobione',
        );
    });

    it('leaves a signed-in reader alone', () => {
        const href = personalListLoginRedirectHref({
            viewer: { uuid: 'user-1' },
            isMaterialCatalogue: true,
            requestedList: 'zapisane',
        });

        assert.equal(href, null);
    });

    it('leaves a guest on the plain catalogue alone', () => {
        const href = personalListLoginRedirectHref({
            viewer: null,
            isMaterialCatalogue: true,
            requestedList: undefined,
        });

        assert.equal(href, null);
    });

    it('never fires outside the material catalogue', () => {
        const href = personalListLoginRedirectHref({
            viewer: null,
            isMaterialCatalogue: false,
            requestedList: 'zapisane',
        });

        assert.equal(href, null);
    });

    it('treats an unrecognised list value as the catalogue, not a redirect', () => {
        const href = personalListLoginRedirectHref({
            viewer: null,
            isMaterialCatalogue: true,
            requestedList: 'cokolwiek',
        });

        assert.equal(href, null);
    });
});
