import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { candidateProfileFormSchema } from '@/lib/candidate-profile/schemas';
import {
    describeCandidateProfileStatus,
    getTakenCategories,
} from '@/lib/candidate-profile/status';

describe('describeCandidateProfileStatus', () => {
    it('names the school holding the profile', () => {
        assert.equal(
            describeCandidateProfileStatus({
                status: 'BLOCKED',
                blockedBySchool: 'AUTOWERA',
            }),
            'W szkole AUTOWERA',
        );
    });

    it('falls back when the school is missing from a blocked profile', () => {
        assert.equal(
            describeCandidateProfileStatus({
                status: 'BLOCKED',
                blockedBySchool: null,
            }),
            'W szkole',
        );
    });

    it('says the number is still coming', () => {
        assert.equal(
            describeCandidateProfileStatus({
                status: 'AWAITING',
                blockedBySchool: null,
            }),
            'Czeka na numer z urzędu',
        );
    });

    it('says a free profile is in the person own hands', () => {
        assert.equal(
            describeCandidateProfileStatus({
                status: 'AVAILABLE',
                blockedBySchool: null,
            }),
            'W Twoich rękach',
        );
    });
});

describe('getTakenCategories', () => {
    it('lists the categories that already hold a live profile', () => {
        assert.deepEqual(
            getTakenCategories([
                { category: 'B', status: 'AVAILABLE' },
                { category: 'C', status: 'BLOCKED' },
            ]),
            ['B', 'C'],
        );
    });

    it('frees a category once its profile is archived, because a new one may follow', () => {
        assert.deepEqual(
            getTakenCategories([
                { category: 'B', status: 'ARCHIVED' },
                { category: 'C', status: 'AWAITING' },
            ]),
            ['C'],
        );
    });
});

describe('candidateProfileFormSchema', () => {
    it('keeps the twenty digits, however the office spaced them', () => {
        const parsed = candidateProfileFormSchema.parse({
            category: 'B',
            pkkNumber: '93612 51232 00076 00056',
        });

        assert.deepEqual(parsed, {
            category: 'B',
            pkkNumber: '93612512320007600056',
        });
    });

    it('rejects a missing category', () => {
        const result = candidateProfileFormSchema.safeParse({
            category: '',
            pkkNumber: '93612512320007600056',
        });

        assert.equal(result.success, false);
    });

    it('rejects an empty number, because a row without one saves nothing', () => {
        const result = candidateProfileFormSchema.safeParse({
            category: 'B',
            pkkNumber: '   ',
        });

        assert.equal(result.success, false);
    });

    it('rejects a number that is short of twenty digits', () => {
        const result = candidateProfileFormSchema.safeParse({
            category: 'B',
            pkkNumber: '93612 51232',
        });

        assert.equal(result.success, false);
    });
});
