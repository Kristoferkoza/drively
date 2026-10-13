import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getStudentSummaryTiles } from '@/app/(dashboard)/szkoly/[slug]/kursanci/lib/student-summary-tiles';
import { getWaitingQueueTiles } from '@/app/(dashboard)/szkoly/[slug]/kursanci/lib/waiting-queue-tiles';

const counts = {
    totalCount: 4,
    activeCount: 4,
    withoutInstructorCount: 0,
    unpaidCount: 3,
};

describe('getStudentSummaryTiles', () => {
    it('gives the office every tile', () => {
        const labels = getStudentSummaryTiles(counts, {
            canAssignInstructors: true,
            canCheckPayments: true,
        }).map((tile) => tile.label);

        assert.deepEqual(labels, [
            'Kursanci łącznie',
            'Aktywni',
            'Bez instruktora',
            'Do sprawdzenia płatność',
        ]);
    });

    it('leaves an instructor the tiles they can act on', () => {
        const labels = getStudentSummaryTiles(counts, {
            canAssignInstructors: false,
            canCheckPayments: false,
        }).map((tile) => tile.label);

        assert.deepEqual(labels, ['Kursanci łącznie', 'Aktywni']);
    });
});

describe('getWaitingQueueTiles', () => {
    const queue = {
        totalCount: 5,
        withPreferenceCount: 5,
        withActiveProposalCount: 1,
        longWaitCount: 2,
    };

    it('keeps the whole-school wording on the general queue', () => {
        const tiles = getWaitingQueueTiles(queue);

        assert.equal(tiles.length, 4);
        assert.equal(tiles[0]?.helper, 'Aktywni bez przypisanego instruktora');
    });

    it('names the instructor and drops the tile that equals the queue', () => {
        const tiles = getWaitingQueueTiles(queue, 'Adam Nowak');

        assert.deepEqual(
            tiles.map((tile) => tile.label),
            ['Oczekujący', 'Propozycje instruktora', 'Długo u wybranego'],
        );
        assert.equal(tiles[0]?.helper, 'Czekają na instruktora: Adam Nowak');
        assert.match(tiles[2]?.helper ?? '', /Adam Nowak/);
    });
});
