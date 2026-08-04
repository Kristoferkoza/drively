import {
    EMPTY_STATE_EXAM_DRAFT,
    fromScheduledAt,
    toScheduledAt,
    toStateExamPayload,
    validateStateExamDraft,
    type StateExamDraft,
} from './stateExamDraft';

const draft = (overrides: Partial<StateExamDraft> = {}): StateExamDraft => ({
    ...EMPTY_STATE_EXAM_DRAFT,
    date: '2026-09-14',
    time: '08:30',
    ...overrides,
});

describe('toScheduledAt', () => {
    // This assertion used to read the result back through the *device* calendar
    // and require `getHours() === 8`, which encoded the defect L26-HYG-14 names:
    // it only holds while the phone sits in Europe/Warsaw. The hour comes off a
    // WORD printout and belongs to the school's clock, so the value sent is the
    // naive wall-clock string web already sends, and Django reads it as school
    // time. The conflict is resolved in favour of the row, which is the newer
    // and explicit product intent.
    it('sends the school wall-clock, the same shape web sends', () => {
        expect(toScheduledAt('2026-09-14', '08:30')).toBe('2026-09-14T08:30');
    });

    it('accepts midnight, which is a real hour', () => {
        expect(toScheduledAt('2026-09-14', '00:00')).toBe('2026-09-14T00:00');
    });

    it('rejects a half-filled or unparsable pair', () => {
        expect(toScheduledAt('', '08:30')).toBeNull();
        expect(toScheduledAt('2026-09-14', '')).toBeNull();
        expect(toScheduledAt('2026-09-14', 'rano')).toBeNull();
    });

    it('rejects a day the calendar does not have', () => {
        // The shape alone would accept it, and a naive string carries no parser
        // to catch it later.
        expect(toScheduledAt('2026-02-30', '08:30')).toBeNull();
        expect(toScheduledAt('2026-13-01', '08:30')).toBeNull();
        expect(toScheduledAt('2026-09-14', '24:00')).toBeNull();
    });

    it('round-trips through fromScheduledAt', () => {
        const iso = toScheduledAt('2026-09-14', '08:30') as string;
        expect(fromScheduledAt(iso)).toEqual({
            date: '2026-09-14',
            time: '08:30',
        });
    });
});

describe('fromScheduledAt', () => {
    it('returns blank fields for an exam with no date yet', () => {
        expect(fromScheduledAt(null)).toEqual({ date: '', time: '' });
    });

    it('returns blank fields rather than NaN for a broken value', () => {
        expect(fromScheduledAt('nie-data')).toEqual({ date: '', time: '' });
    });

    it('shows the hour the school sees, not the hour UTC sees', () => {
        // 06:30Z in September is 08:30 in Warsaw (+02:00).
        expect(fromScheduledAt('2026-09-14T06:30:00Z')).toEqual({
            date: '2026-09-14',
            time: '08:30',
        });
    });

    it('follows the school across the daylight-saving boundary', () => {
        // January is +01:00, so the same 06:30Z is 07:30 rather than 08:30.
        expect(fromScheduledAt('2026-01-14T06:30:00Z')).toEqual({
            date: '2026-01-14',
            time: '07:30',
        });
    });

    it('reads a value with no zone as text, never against the phone clock', () => {
        // `new Date('2026-09-14T08:30')` means a different instant in every
        // timezone, and this shape is exactly what web sends and what
        // `toScheduledAt` builds, so it must not go near a Date at all.
        expect(fromScheduledAt('2026-09-14T08:30')).toEqual({
            date: '2026-09-14',
            time: '08:30',
        });
    });
});

// L26-HYG-14, the criterion of the row: a phone whose zone is not the school's.
// Before the fix `toScheduledAt` built a Date from the device calendar and sent
// `toISOString()`, so an exam typed as 08:30 in London reached the school panel
// as 09:30. Fixing only the write would have been worse than leaving it: the
// form would open on the device's hour and save the school's, so opening an exam
// and pressing save would move it.
describe('a phone outside Europe/Warsaw', () => {
    const originalTimezone = process.env.TZ;
    const foreignZones = ['America/New_York', 'Asia/Tokyo', 'UTC'];

    afterEach(() => {
        // Assigning `undefined` would store the string "undefined" and leave
        // every later test file running in whatever zone Node falls back to.
        if (originalTimezone === undefined) delete process.env.TZ;
        else process.env.TZ = originalTimezone;
    });

    it.each(foreignZones)(
        'sends the hour the learner typed, not the one their phone is in (%s)',
        (zone) => {
            process.env.TZ = zone;
            expect(toScheduledAt('2026-09-14', '08:30')).toBe(
                '2026-09-14T08:30',
            );
        },
    );

    it.each(foreignZones)(
        'reads back the hour the school stored, not the device hour (%s)',
        (zone) => {
            process.env.TZ = zone;
            expect(fromScheduledAt('2026-09-14T06:30:00Z')).toEqual({
                date: '2026-09-14',
                time: '08:30',
            });
        },
    );

    it.each(foreignZones)(
        'does not move an exam that was only opened and saved (%s)',
        (zone) => {
            process.env.TZ = zone;
            const stored = '2026-09-14T06:30:00Z';
            const opened = fromScheduledAt(stored);
            // What a save would send back for an untouched form.
            expect(toScheduledAt(opened.date, opened.time)).toBe(
                '2026-09-14T08:30',
            );
        },
    );
});

describe('validateStateExamDraft', () => {
    it('passes a complete draft', () => {
        expect(validateStateExamDraft(draft())).toBeNull();
    });

    it('asks for the date first', () => {
        expect(
            validateStateExamDraft(draft({ date: '', time: '' }))?.field,
        ).toBe('date');
    });

    it('requires the time as well, never defaulting it', () => {
        // A silent midnight would schedule a reminder in the night for a noon exam.
        expect(validateStateExamDraft(draft({ time: '' }))?.field).toBe('time');
    });
});

describe('toStateExamPayload', () => {
    it('always sends STATE, never the school assessment', () => {
        expect(toStateExamPayload(draft()).examKind).toBe('STATE');
    });

    it('carries the chosen type and the instant', () => {
        const payload = toStateExamPayload(draft({ examType: 'PRACTICAL' }));
        expect(payload.examType).toBe('PRACTICAL');
        expect(payload.scheduledAt).toBe(toScheduledAt('2026-09-14', '08:30'));
    });

    it('omits an empty note instead of sending a blank string', () => {
        expect(
            toStateExamPayload(draft({ resultNote: '   ' })),
        ).not.toHaveProperty('resultNote');
    });

    it('trims a note that has one', () => {
        expect(
            toStateExamPayload(draft({ resultNote: '  WORD Kraków  ' }))
                .resultNote,
        ).toBe('WORD Kraków');
    });

    it('never sends a result, which is the register to set', () => {
        expect(Object.keys(toStateExamPayload(draft()))).toEqual([
            'examKind',
            'examType',
            'scheduledAt',
        ]);
    });

    it('throws rather than sending an invalid instant', () => {
        expect(() => toStateExamPayload(draft({ date: '' }))).toThrow();
    });
});
