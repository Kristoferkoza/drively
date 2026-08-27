import {
    DAYS_BEFORE_SWEEP,
    MAX_DAYS_WITHOUT_CONTACT,
    evaluateOfflineAccess,
    isSweepable,
    recordContact,
} from './access';
import type { OfflineState } from './storage';

const DAY_MS = 24 * 60 * 60 * 1000;

function makeState(overrides: Partial<OfflineState> = {}): OfflineState {
    const downloadedAt = '2026-08-01T10:00:00.000Z';
    return {
        releaseVersion: '2026-07',
        downloadedAt,
        layers: ['images'],
        lastContactAt: downloadedAt,
        complete: true,
        accessExpiresAt: '2026-09-01T10:00:00.000Z',
        highestSeenAt: downloadedAt,
        exam: {
            blueprint: [{ scope: 'basic', points: 3, count: 10 }],
            totalSeconds: 1500,
            basicReadSeconds: 20,
            basicAnswerSeconds: 15,
            specialistTotalSeconds: 50,
            passScore: 68,
        },
        ...overrides,
    };
}

function daysAfter(iso: string, days: number): Date {
    return new Date(new Date(iso).getTime() + days * DAY_MS);
}

describe('evaluateOfflineAccess', () => {
    it('allows study inside the paid period', () => {
        const access = evaluateOfflineAccess(
            makeState(),
            new Date('2026-08-15T10:00:00.000Z'),
        );

        expect(access.state).toBe('valid');
    });

    it('closes the moment the paid period ends, without asking the server', () => {
        const access = evaluateOfflineAccess(
            makeState(),
            new Date('2026-09-01T10:00:01.000Z'),
        );

        expect(access.state).toBe('expired');
    });

    it('treats a clock turned back past what it already saw as tampering', () => {
        const state = makeState({ highestSeenAt: '2026-08-20T10:00:00.000Z' });

        const access = evaluateOfflineAccess(
            state,
            new Date('2026-08-01T10:00:00.000Z'),
        );

        expect(access.state).toBe('clock-rolled-back');
    });

    it('tolerates a small backwards step, which is a timezone, not tampering', () => {
        const state = makeState({ highestSeenAt: '2026-08-15T10:00:00.000Z' });

        const access = evaluateOfflineAccess(
            state,
            new Date('2026-08-15T08:00:00.000Z'),
        );

        expect(access.state).toBe('valid');
    });

    it('goes stale after a long stretch with no contact at all', () => {
        const state = makeState({ accessExpiresAt: null });

        const access = evaluateOfflineAccess(
            state,
            daysAfter(state.downloadedAt, MAX_DAYS_WITHOUT_CONTACT + 1),
        );

        expect(access.state).toBe('stale');
    });

    it('does not go stale a week without signal, which is what offline is for', () => {
        const state = makeState({ accessExpiresAt: null });

        const access = evaluateOfflineAccess(
            state,
            daysAfter(state.downloadedAt, 7),
        );

        expect(access.state).toBe('valid');
    });

    it('treats access without an end date as open ended', () => {
        const access = evaluateOfflineAccess(
            makeState({ accessExpiresAt: null }),
            daysAfter('2026-08-01T10:00:00.000Z', 3),
        );

        expect(access).toEqual({ state: 'valid', expiresAt: null });
    });
});

describe('isSweepable', () => {
    it('keeps the files right after access ends, so renewing costs no download', () => {
        const state = makeState();

        expect(isSweepable(state, daysAfter(state.accessExpiresAt!, 1))).toBe(
            false,
        );
    });

    it('sweeps once the download has been unusable for a long time', () => {
        const state = makeState();

        expect(
            isSweepable(
                state,
                daysAfter(state.accessExpiresAt!, DAYS_BEFORE_SWEEP + 1),
            ),
        ).toBe(true);
    });

    it('never sweeps a download whose access has no end', () => {
        const state = makeState({ accessExpiresAt: null });

        expect(isSweepable(state, daysAfter(state.downloadedAt, 3650))).toBe(
            false,
        );
    });
});

describe('recordContact', () => {
    it('takes the refreshed expiry from the server', () => {
        const updated = recordContact(
            makeState(),
            '2026-12-01T10:00:00.000Z',
            new Date('2026-08-10T10:00:00.000Z'),
        );

        expect(updated.accessExpiresAt).toBe('2026-12-01T10:00:00.000Z');
    });

    it('moves the clock guard forward', () => {
        const updated = recordContact(
            makeState(),
            null,
            new Date('2026-08-10T10:00:00.000Z'),
        );

        expect(updated.highestSeenAt).toBe('2026-08-10T10:00:00.000Z');
    });

    it('corrects a guard left in the future by a phone whose clock ran ahead', () => {
        // Keeping the highest value ever seen locked offline study for good:
        // one reading from a clock set to next year made every later reading
        // look like a rollback, and the message told the learner to connect,
        // which changed nothing. Contact decides what time it is.
        const state = makeState({ highestSeenAt: '2027-08-20T10:00:00.000Z' });

        const updated = recordContact(
            state,
            null,
            new Date('2026-08-10T10:00:00.000Z'),
        );

        expect(updated.highestSeenAt).toBe('2026-08-10T10:00:00.000Z');
        expect(
            evaluateOfflineAccess(updated, new Date('2026-08-10T10:00:01.000Z'))
                .state,
        ).toBe('valid');
    });

    it('restarts the no-contact clock, so checking in keeps offline study alive', () => {
        const state = makeState({ accessExpiresAt: null });
        const muchLater = daysAfter(state.downloadedAt, 25);

        const updated = recordContact(state, null, muchLater);

        // Twenty days after that contact is still well inside the window, even
        // though it is far past thirty days from the download itself.
        const access = evaluateOfflineAccess(
            updated,
            daysAfter(muchLater.toISOString(), 20),
        );
        expect(access.state).toBe('valid');
    });
});
