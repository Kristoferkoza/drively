import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { routePath } from '@/lib/routes/path';

// These cases came from tests/server/path.test.ts, which covered the second,
// byte-identical implementation of this formatter (L26-HYG-08). They are kept
// verbatim in intent because they exercise the backend-API shape of a template:
// a trailing slash and two params in one path.
describe('routePath on backend API templates', () => {
    it('formats paths without parameters', () => {
        assert.equal(
            routePath('/api/v1/auth/me/').format(),
            '/api/v1/auth/me/',
        );
    });

    it('formats and URL-encodes path parameters', () => {
        const schoolPath = routePath(
            '/api/v1/schools/memberships/{schoolSlug}/documents/{documentUuid}/',
        );

        assert.equal(
            schoolPath.format({
                schoolSlug: 'school/with/slash',
                documentUuid: 'document with space',
            }),
            '/api/v1/schools/memberships/school%2Fwith%2Fslash/documents/document%20with%20space/',
        );
    });

    it('throws when a required path parameter is missing at runtime', () => {
        const lessonPath = routePath(
            '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/',
        );

        assert.throws(
            () =>
                lessonPath.format({
                    schoolSlug: 'school-uuid',
                    lessonUuid: '',
                }),
            /Missing value for route param/,
        );
    });
});
