import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    SCHOOL_COVER_PATTERN_COUNT,
    getSchoolCoverPattern,
} from '@/lib/school-identity';

describe('school cover pattern', () => {
    it('gives one school the same pattern every time', () => {
        // It runs on the server and again on the client, so anything random
        // would both hydrate badly and change under the reader on a rebuild.
        const first = getSchoolCoverPattern('OSK Autowera');
        const second = getSchoolCoverPattern('OSK Autowera');

        assert.equal(first, second);
    });

    it('tells neighbouring schools apart', () => {
        const names = [
            'OSK Autowera',
            'Szkoła Jazdy Kierunek',
            'Prawo Jazdy Express',
            'Akademia Kierowcy',
            'Nauka Jazdy Wola',
            'OSK Mokotów',
        ];

        const used = new Set(names.map(getSchoolCoverPattern));

        // The point of the whole file is that a list of schools without photos
        // is not a column of identical tiles.
        assert.ok(
            used.size > 1,
            'every school in the sample drew the same pattern',
        );
        assert.ok(used.size <= SCHOOL_COVER_PATTERN_COUNT);
    });

    it('draws in currentColor, so the hue stays with the token class', () => {
        // DESIGN.md keeps colour for signalling a state. Identity here is
        // carried by geometry; a hard-coded colour would smuggle the hue back.
        for (const name of ['a', 'bb', 'ccc', 'dddd', 'eeeee']) {
            const pattern = getSchoolCoverPattern(name);
            assert.ok(pattern);

            assert.match(pattern, /currentColor/);
            assert.doesNotMatch(pattern, /#|rgb|oklch|hsl/);
        }
    });
});
