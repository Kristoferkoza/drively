import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { describeCandidateProfileStatus } from '@/lib/candidate-profile/status';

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
