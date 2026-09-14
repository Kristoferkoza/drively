import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { dedupeDriverZonePostsAcrossSections } from '@/app/(dashboard)/strefa-kierowcy/lib/utils/dedupe-posts';

const post = (uuid: string) => ({ uuid });

describe('dedupeDriverZonePostsAcrossSections', () => {
    it('removes posts from later sections when they were seen in earlier ones', () => {
        const result = dedupeDriverZonePostsAcrossSections(
            [
                [post('a'), post('b')],
                [post('b'), post('c')],
            ],
            10,
        );

        assert.deepEqual(result, [[post('a'), post('b')], [post('c')]]);
    });

    it('removes duplicates within a single section', () => {
        const result = dedupeDriverZonePostsAcrossSections(
            [[post('a'), post('a'), post('b')]],
            10,
        );

        assert.deepEqual(result, [[post('a'), post('b')]]);
    });

    it('trims every section to the limit after deduplication', () => {
        const result = dedupeDriverZonePostsAcrossSections(
            [[post('a'), post('b'), post('c'), post('d')]],
            2,
        );

        assert.deepEqual(result, [[post('a'), post('b')]]);
    });

    it('applies the limit only after the seen posts are filtered out', () => {
        const result = dedupeDriverZonePostsAcrossSections(
            [[post('a')], [post('a'), post('b'), post('c')]],
            2,
        );

        assert.deepEqual(result, [[post('a')], [post('b'), post('c')]]);
    });

    it('keeps the order and handles empty sections', () => {
        const result = dedupeDriverZonePostsAcrossSections(
            [[], [post('a')], []],
            3,
        );

        assert.deepEqual(result, [[], [post('a')], []]);
    });
});
