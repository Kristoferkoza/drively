import { render, screen } from '@testing-library/react-native';

import { SignaturePanel } from './SignaturePanel';
import { type LessonDocumentation, type LessonOfficialEntry } from './api';

// SignaturePanel is provider-free (pure props in, text/buttons out), so it
// renders bare like QueryState, no app provider stack needed.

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
    instructorSignedAt: '2026-07-29T10:35:00+02:00',
    studentSignedAt: '2026-07-29T10:36:00+02:00',
    lockedAt: '2026-07-29T11:00:00+02:00',
    lockedByName: 'Adam Instruktor',
    ...overrides,
});

const documentation = (
    permissions: LessonDocumentation['permissions'],
): LessonDocumentation => ({
    lesson: {
        uuid: 'lesson-1',
        status: 'completed',
        date: '2026-07-29',
        startTime: '09:00',
        endTime: '10:30',
        studentName: 'Lena Kursantka',
        instructorName: 'Adam Instruktor',
        vehicleName: 'Toyota Yaris',
        category: 'B',
    },
    officialEntry: entry(),
    permissions,
});

describe('SignaturePanel', () => {
    // QA-MOBILE-004: a staff member without `canCorrectOfficialEntry`
    // (instructor, office) reached this card with no way to submit a
    // correction and no hint who could. The description now names an
    // addressee instead of stopping at "a correction approved by the
    // school".
    it('names who to contact for a correction on a locked entry, for a member who cannot request one', () => {
        render(
            <SignaturePanel
                documentation={documentation({
                    canSignOfficialEntry: false,
                    canLockOfficialEntry: false,
                    canCorrectOfficialEntry: false,
                })}
                busy={false}
                onSignInstructor={jest.fn()}
                onSignStudent={jest.fn()}
                onLock={jest.fn()}
            />,
        );

        expect(
            screen.getByText(/Skontaktuj się z właścicielem szkoły lub biurem/),
        ).toBeTruthy();
    });
});
