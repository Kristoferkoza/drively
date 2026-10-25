import { type ReactNode } from 'react';

import {
    fetchLessonDocumentation,
    type LessonDocumentation,
    type LessonOfficialEntry,
} from '@/features/documentation/api';
import { renderWithProviders, screen } from '@/test';

import DocumentationScreen from '../../app/(app)/szkola/dokumentacja/[uuid]';

/**
 * The wiring `entrySteps.test.ts` cannot pin: a member who may neither sign, lock nor correct
 * a locked entry is the one shown who to ask, the reader most easily left at a dead end.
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
    canConfirmStudentSignature: false,
    ...overrides,
});

const documentation = (
    permissions: LessonDocumentation['permissions'],
    officialEntry: LessonOfficialEntry = entry(),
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
    officialEntry,
    permissions,
});

const managerOnAnotherInstructorsLesson = {
    canSignOfficialEntry: false,
    canConfirmStudentSignature: true,
    canLockOfficialEntry: true,
    canCorrectOfficialEntry: true,
};

describe('lesson documentation screen', () => {
    it('names who to contact for a correction, for a member who cannot request one', async () => {
        mockedFetch.mockResolvedValue(
            documentation({
                canSignOfficialEntry: false,
                canConfirmStudentSignature: false,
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
                canConfirmStudentSignature: false,
                canLockOfficialEntry: false,
                canCorrectOfficialEntry: false,
            }),
        );

        renderWithProviders(<DocumentationScreen />);

        expect(await screen.findByText('29.07.2026, 09:00-10:30')).toBeTruthy();
    });

    it('leaves the instructor signature to the instructor, even for the office', async () => {
        mockedFetch.mockResolvedValue(
            documentation(
                managerOnAnotherInstructorsLesson,
                entry({
                    instructorSignedAt: null,
                    studentSignedAt: null,
                    lockedAt: null,
                }),
            ),
        );

        renderWithProviders(<DocumentationScreen />);

        expect(
            await screen.findByText('Czeka na podpis instruktora'),
        ).toBeTruthy();
        expect(screen.queryByText('Twój podpis')).toBeNull();
        expect(screen.queryByText('Podpisz jako instruktor')).toBeNull();
    });

    it('lets the office record the paper signature once the instructor signed', async () => {
        mockedFetch.mockResolvedValue(
            documentation(
                managerOnAnotherInstructorsLesson,
                entry({
                    studentSignedAt: null,
                    lockedAt: null,
                    canConfirmStudentSignature: true,
                }),
            ),
        );

        renderWithProviders(<DocumentationScreen />);

        expect(
            await screen.findByText('Podpis papierowy kursanta'),
        ).toBeTruthy();
        expect(
            screen.queryByText('Podpis składa instruktor prowadzący tę jazdę.'),
        ).toBeNull();
    });
});
