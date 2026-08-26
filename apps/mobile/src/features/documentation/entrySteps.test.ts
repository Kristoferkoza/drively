import { type LessonDocumentation, type LessonOfficialEntry } from './api';
import {
    getDocumentationStep,
    getMissingFields,
    getStepCopy,
} from './entrySteps';

const entry = (
    overrides: Partial<LessonOfficialEntry> = {},
): LessonOfficialEntry => ({
    uuid: 'entry-1',
    status: 'completed',
    statusLabel: 'Uzupełniony',
    lessonDate: '2026-07-29',
    durationMinutes: 90,
    practiceUnits: 2,
    kilometers: 42,
    officialTopic: 'Jazda w ruchu miejskim',
    startLocation: 'Plac manewrowy',
    studentNameSnapshot: 'Lena Kursantka',
    categorySnapshot: 'B',
    vehicleRegistrationSnapshot: 'WX 12345',
    instructorNameSnapshot: 'Adam Instruktor',
    instructorRecordNumberSnapshot: 'INS/2026/1',
    startedAt: '2026-07-29T09:00:00+02:00',
    endedAt: '2026-07-29T10:30:00+02:00',
    instructorSignedAt: null,
    studentSignedAt: null,
    lockedAt: null,
    lockedByName: '',
    ...overrides,
});

const documentation = (
    officialEntry: LessonOfficialEntry | null,
    lessonStatus = 'completed',
): LessonDocumentation => ({
    lesson: {
        uuid: 'lesson-1',
        status: lessonStatus,
        date: '2026-07-29',
        startTime: '09:00',
        endTime: '10:30',
        studentName: 'Lena Kursantka',
        instructorName: 'Adam Instruktor',
        vehicleName: 'Toyota Yaris',
        category: 'B',
    },
    officialEntry,
    permissions: {
        canSignOfficialEntry: true,
        canLockOfficialEntry: true,
        canCorrectOfficialEntry: false,
    },
});

describe('getMissingFields', () => {
    it('names every field the backend refuses to sign without', () => {
        // Mirrors _build_signature_readiness_errors. Finding this out here
        // beats finding it out after the phone is already in the learner's hand.
        const missing = getMissingFields(
            entry({ vehicleRegistrationSnapshot: '', practiceUnits: null }),
        );

        expect(missing).toEqual([
            'vehicleRegistrationSnapshot',
            'practiceUnits',
        ]);
    });

    it('says nothing about a complete entry', () => {
        expect(getMissingFields(entry())).toEqual([]);
    });
});

describe('getDocumentationStep', () => {
    it('walks the signatures in the order the regulation sets', () => {
        expect(getDocumentationStep(documentation(entry()))).toBe(
            'awaiting-instructor',
        );
        expect(
            getDocumentationStep(
                documentation(
                    entry({ instructorSignedAt: '2026-07-29T10:35:00+02:00' }),
                ),
            ),
        ).toBe('awaiting-student');
        expect(
            getDocumentationStep(
                documentation(
                    entry({
                        instructorSignedAt: '2026-07-29T10:35:00+02:00',
                        studentSignedAt: '2026-07-29T10:36:00+02:00',
                    }),
                ),
            ),
        ).toBe('ready-to-lock');
    });

    it('stops at missing data before offering any signature', () => {
        expect(
            getDocumentationStep(
                documentation(entry({ durationMinutes: null })),
            ),
        ).toBe('missing-data');
    });

    it('treats a locked entry as finished whatever else is set', () => {
        expect(
            getDocumentationStep(
                documentation(entry({ lockedAt: '2026-07-29T11:00:00+02:00' })),
            ),
        ).toBe('locked');
    });

    it('offers nothing while the lesson is not closed', () => {
        // The backend creates the entry at completion, so a card before that
        // would be a screen about a record that does not exist yet.
        expect(getDocumentationStep(documentation(null))).toBe('not-completed');
        expect(getDocumentationStep(documentation(entry(), 'scheduled'))).toBe(
            'not-completed',
        );
    });
});

describe('getStepCopy', () => {
    // QA-MOBILE-004: the locked state used to end at "a correction approved
    // by the school", without naming who that is. A staff member without
    // `canCorrectLessonDocumentation` (instructor, office) had no way to find
    // out from the screen itself. The neighbouring `missing-data` copy
    // already names an addressee ("Skontaktuj się z biurem"); `locked` now
    // does the same.
    it('names who to contact for a correction on a locked entry', () => {
        expect(getStepCopy('locked').description).toContain(
            'Skontaktuj się z właścicielem szkoły lub biurem',
        );
    });
});
