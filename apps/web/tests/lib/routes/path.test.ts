import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { apiPath, routePath } from '@/lib/routes/path';

// These cases came from tests/server/path.test.ts, which covered the second,
// byte-identical implementation of this formatter (L26-HYG-08). They are kept
// verbatim in intent because they exercise the backend-API shape of a template:
// a trailing slash and two params in one path.
describe('apiPath on backend API templates', () => {
    it('formats paths without parameters', () => {
        assert.equal(apiPath('/api/v1/auth/me/').format(), '/api/v1/auth/me/');
    });

    it('formats and URL-encodes path parameters', () => {
        const schoolPath = apiPath(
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
        const lessonPath = apiPath(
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

// An app route param is one segment of the address. Encoding a slash inside it
// produced a link matching no route, which shipped as two dead buttons in the
// course completion package.
describe('routePath on application routes', () => {
    const studentTab = routePath(
        '/szkoly/{schoolSlug}/kursanci/{courseUuid}/{tab}',
    );

    it('rejects a parameter spanning more than one segment', () => {
        assert.throws(
            () =>
                studentTab.format({
                    schoolSlug: 'warszawa-autowera',
                    courseUuid: 'course-uuid',
                    tab: 'dokumentacja/wydruk',
                }),
            /must be a single segment/,
        );
    });

    it('still formats single-segment parameters', () => {
        assert.equal(
            studentTab.format({
                schoolSlug: 'warszawa-autowera',
                courseUuid: 'course-uuid',
                tab: 'formalnosci',
            }),
            '/szkoly/warszawa-autowera/kursanci/course-uuid/formalnosci',
        );
    });
});
