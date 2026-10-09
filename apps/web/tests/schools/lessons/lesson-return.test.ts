import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    readLessonReturnParam,
    resolveLessonReturnHref,
    withLessonReturn,
} from '@/app/(dashboard)/szkoly/[slug]/lekcje/lib/lesson-return';

const UPCOMING = '/szkoly/osk/lekcje/nadchodzace';

describe('lesson documentation return address', () => {
    it('returns to the lesson list it came from, with its filters', () => {
        assert.equal(
            resolveLessonReturnHref(
                'osk',
                '/szkoly/osk/lekcje/do-uzupelnienia?stan=instructor_overdue&strona=2',
            ),
            '/szkoly/osk/lekcje/do-uzupelnienia?stan=instructor_overdue&strona=2',
        );
        assert.equal(
            resolveLessonReturnHref('osk', '/szkoly/osk/lekcje/przeszle'),
            '/szkoly/osk/lekcje/przeszle',
        );
    });

    it('falls back to upcoming without a lesson list of this school', () => {
        for (const value of [
            undefined,
            ['/szkoly/osk/lekcje/przeszle'],
            'https://example.com/szkoly/osk/lekcje/przeszle',
            '//example.com/szkoly/osk/lekcje/przeszle',
            '/szkoly/inna/lekcje/przeszle',
            '/szkoly/osk/kursanci',
        ]) {
            assert.equal(resolveLessonReturnHref('osk', value), UPCOMING);
        }
    });

    it('carries the address through a link and reads it back', () => {
        const href = withLessonReturn(
            '/szkoly/osk/lekcje/abc/dokumentacja',
            '/szkoly/osk/lekcje/do-uzupelnienia?strona=2',
        );
        const url = new URL(href, 'http://localhost');

        assert.equal(url.pathname, '/szkoly/osk/lekcje/abc/dokumentacja');
        assert.equal(
            readLessonReturnParam(Object.fromEntries(url.searchParams)),
            '/szkoly/osk/lekcje/do-uzupelnienia?strona=2',
        );
    });
});
