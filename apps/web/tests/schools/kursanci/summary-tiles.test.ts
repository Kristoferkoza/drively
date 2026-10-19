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
            dataScope: 'school',
        }).map((tile) => tile.label);

        assert.deepEqual(labels, [
            'Kursanci w szkole',
            'Aktywni',
            'Bez instruktora',
            'Płatności do sprawdzenia',
        ]);
    });

    it('leaves an instructor the tiles they can act on, named for their own students', () => {
        const labels = getStudentSummaryTiles(counts, {
            canAssignInstructors: false,
            canCheckPayments: false,
            dataScope: 'own',
        }).map((tile) => tile.label);

        assert.deepEqual(labels, ['Twoi kursanci', 'Aktywni']);
    });

    it('names the branches for a branch-scoped reader', () => {
        const [total] = getStudentSummaryTiles(counts, {
            canAssignInstructors: true,
            canCheckPayments: false,
            dataScope: 'branches',
        });

        assert.equal(total?.label, 'Kursanci oddziałów');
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
            [
                'Oczekujący',
                'Propozycje instruktora',
                'Długo czekają na wybranego',
            ],
        );
        assert.equal(tiles[0]?.helper, 'Czekają na instruktora: Adam Nowak');
        assert.match(tiles[2]?.helper ?? '', /Adam Nowak/);
    });
});
