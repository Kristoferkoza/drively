import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { path } from '@/server/path';

describe('path', () => {
    it('formats paths without parameters', () => {
        assert.equal(path('/api/v1/auth/me/').format(), '/api/v1/auth/me/');
    });

    it('formats and URL-encodes path parameters', () => {
        const schoolPath = path(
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
        const lessonPath = path(
            '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/',
        );

        assert.throws(
            () =>
                lessonPath.format({
                    schoolSlug: 'school-uuid',
                    lessonUuid: '',
                }),
            /Missing value for path param/,
        );
    });
});
