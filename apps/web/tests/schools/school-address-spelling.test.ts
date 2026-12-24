import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isSchoolUuidSpelling } from '@/lib/routes/school-reference';

describe('the panel addresses a school by slug only', () => {
    it('recognises the uuid spelling that the API accepts and the panel does not', () => {
        // The API takes a slug or a uuid (mobile sends the uuid it stores), but the web route
        // needs the slug for its breadcrumb.
        assert.equal(
            isSchoolUuidSpelling('ddf16963-8ae6-4110-b21e-9e98d5fa7a8c'),
            true,
        );
        assert.equal(
            isSchoolUuidSpelling('DDF16963-8AE6-4110-B21E-9E98D5FA7A8C'),
            true,
        );
    });

    it('leaves real slugs alone, including ones full of hyphens and digits', () => {
        for (const slug of [
            'warszawa-autowera',
            'torun-centrum-wiatrak',
            'warszawa-auto-nurt',
            'osk-123',
            'a',
        ]) {
            assert.equal(
                isSchoolUuidSpelling(slug),
                false,
                `slug ${slug} must not be read as a uuid`,
            );
        }
    });

    it('does not fire on something that merely looks uuid-ish', () => {
        // A near miss has to stay a normal slug, so it reaches the school lookup
        // and gets the ordinary "no such school" answer rather than a rule about
        // spelling.
        assert.equal(isSchoolUuidSpelling('ddf16963-8ae6-4110-b21e'), false);
        assert.equal(
            isSchoolUuidSpelling('ddf16963-8ae6-4110-b21e-9e98d5fa7a8c-extra'),
            false,
        );
        assert.equal(
            isSchoolUuidSpelling('zzzzzzzz-8ae6-4110-b21e-9e98d5fa7a8c'),
            false,
        );
    });
});
