import { type ReactNode } from 'react';

import {
    fetchLessonDocumentation,
    type LessonDocumentation,
    type LessonOfficialEntry,
} from '@/features/documentation/api';
import { renderWithProviders, screen } from '@/test';

import DocumentationScreen from '../../app/(app)/szkola/dokumentacja/[uuid]';

/**
 * QA-MOBILE-004, carried over from SignaturePanel when the screen absorbed it.
 *
 * entrySteps.test.ts already pins the sentence itself. What it cannot pin is
 * the wiring: that a staff member who may neither sign, lock nor correct a
 * locked entry is the one who actually gets shown who to ask. That reader is
 * the whole point of the copy, and they are the reader most easily left with a
 * dead end.
 */
jest.mock('expo-router', () => ({
    Stack: { Screen: () => null },
    router: { push: jest.fn(), back: jest.fn() },
    useLocalSearchParams: () => ({ uuid: 'lesson-1' }),
}));

jest.mock('@/features/memberships/SchoolGate', () => ({
    useSchoolAccess: () => ({
        activeSchool: { uuid: 'school-1' },
        schoolUuid: 'school-1',
        allowed: true,
        status: 'ready',
        refetch: jest.fn(),
    }),
    SchoolGate: ({ children }: { children: ReactNode }) => children,
}));

jest.mock('@/features/documentation/api', () => ({
    fetchLessonDocumentation: jest.fn(),
    signOfficialEntry: jest.fn(),
    lockOfficialEntry: jest.fn(),
    requestAmendment: jest.fn(),
}));

const mockedFetch = fetchLessonDocumentation as jest.MockedFunction<
    typeof fetchLessonDocumentation
>;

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
        // As the backend sends them: HH:MM:SS.
        startTime: '09:00:00',
        endTime: '10:30:00',
        studentName: 'Lena Kursantka',
        instructorName: 'Adam Instruktor',
        vehicleName: 'Toyota Yaris',
        category: 'B',
    },
    officialEntry: entry(),
    permissions,
});

describe('lesson documentation screen', () => {
    it('names who to contact for a correction, for a member who cannot request one', async () => {
        mockedFetch.mockResolvedValue(
            documentation({
                canSignOfficialEntry: false,
                canLockOfficialEntry: false,
                canCorrectOfficialEntry: false,
            }),
        );

        renderWithProviders(<DocumentationScreen />);

        expect(
            await screen.findByText(
                /Skontaktuj się z właścicielem szkoły lub biurem/,
            ),
        ).toBeTruthy();
    });

    it('states the lesson hours without the seconds the backend sends', async () => {
        mockedFetch.mockResolvedValue(
            documentation({
                canSignOfficialEntry: false,
                canLockOfficialEntry: false,
                canCorrectOfficialEntry: false,
            }),
        );

        renderWithProviders(<DocumentationScreen />);

        expect(await screen.findByText('29.07.2026, 09:00-10:30')).toBeTruthy();
    });
});
