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
    it('reads the date and time as local wall-clock fields', () => {
        const iso = toScheduledAt('2026-09-14', '08:30');
        const at = new Date(iso as string);
        expect(at.getFullYear()).toBe(2026);
        expect(at.getMonth()).toBe(8);
        expect(at.getDate()).toBe(14);
        expect(at.getHours()).toBe(8);
        expect(at.getMinutes()).toBe(30);
    });

    it('accepts midnight, which is a real hour', () => {
        expect(toScheduledAt('2026-09-14', '00:00')).not.toBeNull();
    });

    it('rejects a half-filled or unparsable pair', () => {
        expect(toScheduledAt('', '08:30')).toBeNull();
        expect(toScheduledAt('2026-09-14', '')).toBeNull();
        expect(toScheduledAt('2026-09-14', 'rano')).toBeNull();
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
