import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { dedupeDriverZonePostsAcrossSections } from '@/app/(dashboard)/strefa-kierowcy/lib/utils/dedupePosts';

const post = (uuid: string) => ({ uuid });

describe('dedupeDriverZonePostsAcrossSections', () => {
    it('usuwa z pozniejszych sekcji posty widziane we wczesniejszych', () => {
        const result = dedupeDriverZonePostsAcrossSections(
            [
                [post('a'), post('b')],
                [post('b'), post('c')],
            ],
            10,
        );

        assert.deepEqual(result, [[post('a'), post('b')], [post('c')]]);
    });

    it('usuwa duplikaty wewnatrz jednej sekcji', () => {
        const result = dedupeDriverZonePostsAcrossSections(
            [[post('a'), post('a'), post('b')]],
            10,
        );

        assert.deepEqual(result, [[post('a'), post('b')]]);
    });

    it('przycina kazda sekcje do limitu po deduplikacji', () => {
        const result = dedupeDriverZonePostsAcrossSections(
            [[post('a'), post('b'), post('c'), post('d')]],
            2,
        );

        assert.deepEqual(result, [[post('a'), post('b')]]);
    });

    it('limit obowiazuje dopiero po odfiltrowaniu widzianych', () => {
        const result = dedupeDriverZonePostsAcrossSections(
            [[post('a')], [post('a'), post('b'), post('c')]],
            2,
        );

        assert.deepEqual(result, [[post('a')], [post('b'), post('c')]]);
    });

    it('zachowuje kolejnosc i obsluguje puste sekcje', () => {
        const result = dedupeDriverZonePostsAcrossSections(
            [[], [post('a')], []],
            3,
        );

        assert.deepEqual(result, [[], [post('a')], []]);
    });
});
