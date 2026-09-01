import { type ReactNode } from 'react';

import { fetchSchoolLesson, type SchoolLesson } from '@/features/lessons/api';
import { fireEvent, renderWithProviders, screen, waitFor } from '@/test';

import SchoolLessonDetailScreen from '../../app/(app)/szkola/jazda/[uuid]';

// The screen was five cards of equal weight and is now the "Tablica" header
// over row groups; the rebuild also deleted LessonDetail and LessonContactCard,
// which nothing else used. Nothing pinned the composition before, so these
// tests hold what the redesign is allowed to keep and the two facts it must not
// lose: the licence category stays reachable by a screen reader, and a lesson
// that cannot be loaded offers a way out.
const mockPush = jest.fn();
const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
    useLocalSearchParams: () => ({ uuid: 'lesson-1' }),
    Stack: { Screen: () => null },
    router: {
        push: (...args: unknown[]) => mockPush(...args),
        replace: (...args: unknown[]) => mockReplace(...args),
    },
}));

// The gate has its own suite; this one is about what the screen renders once
// the gate has said yes.
jest.mock('@/features/memberships/SchoolGate', () => ({
    SchoolGate: ({ children }: { children: ReactNode }) => <>{children}</>,
    useSchoolAccess: () => ({
        activeSchool: { uuid: 'school-1' },
        schoolUuid: 'school-1',
        allowed: true,
        status: 'ready',
        refetch: jest.fn(),
    }),
}));

// LessonCloseCard imports the two closing calls from this same module, so all
// three are stubbed together.
jest.mock('@/features/lessons/api', () => ({
    fetchSchoolLesson: jest.fn(),
    completeSchoolLesson: jest.fn(),
    markSchoolLessonNoShow: jest.fn(),
}));

const mockedFetchSchoolLesson = fetchSchoolLesson as jest.MockedFunction<
    typeof fetchSchoolLesson
>;

const lesson = (overrides: Partial<SchoolLesson> = {}): SchoolLesson => ({
    uuid: 'lesson-1',
    status: 'scheduled',
    date: '2026-01-15',
    startTime: '08:00:00',
    endTime: '09:30:00',
    studentName: 'Anna Kowalska',
    studentEmail: 'anna@example.com',
    studentPhone: '+48 501 630 640',
    instructorName: 'Adam Instruktor',
    vehicleName: 'Toyota Yaris WX 12345',
    category: 'C+E',
    topicLabel: 'Parkowanie równoległe',
    practiceUnits: 1.5,
    startLocation: 'Plac manewrowy',
    startLocationNote: '',
    sourceType: 'course_enrollment',
    serviceName: '',
    cancellationReason: '',
    completionNote: '',
    completedByName: '',
    completedAt: null,
    noShowNote: '',
    noShowMarkedByName: '',
    noShowMarkedAt: null,
    canComplete: false,
    canMarkNoShow: false,
    ...overrides,
});

describe('SchoolLessonDetailScreen', () => {
    it('keeps the licence category readable on a lesson settled from an hour balance', async () => {
        mockedFetchSchoolLesson.mockResolvedValue(
            lesson({ sourceType: 'driving_hour_balance', serviceName: '' }),
        );

        renderWithProviders(<SchoolLessonDetailScreen />);

        // ScreenHeader hides the plate from assistive tech, and RNTL skips
        // hidden subtrees by default, so this match is the labelled row and
        // nothing else. An hour-balance lesson settles as "Saldo godzin",
        // which never names the category, so a plate-only category would be
        // absent from the accessibility tree entirely.
        expect(await screen.findByText('C+E')).toBeTruthy();
        expect(screen.getByText('Kategoria')).toBeTruthy();
        expect(screen.getByText('Saldo godzin')).toBeTruthy();
    });

    it('names the category on a course lesson too, without repeating it in the settlement', async () => {
        mockedFetchSchoolLesson.mockResolvedValue(lesson());

        renderWithProviders(<SchoolLessonDetailScreen />);

        expect(await screen.findByText('C+E')).toBeTruthy();
        expect(screen.getByText('Godziny z kursu')).toBeTruthy();
    });

    it('leaves an ordinary scheduled lesson unmarked', async () => {
        mockedFetchSchoolLesson.mockResolvedValue(lesson());

        renderWithProviders(<SchoolLessonDetailScreen />);

        expect(await screen.findByText('Anna Kowalska')).toBeTruthy();
        // Marking every lesson marks none of them (DESIGN.md section 5).
        expect(screen.queryByText('Zaplanowana')).toBeNull();
    });

    it('says in words what happened to a lesson nobody came to', async () => {
        mockedFetchSchoolLesson.mockResolvedValue(
            lesson({
                status: 'no_show',
                noShowMarkedByName: 'Adam Instruktor',
                noShowNote: 'Kursant nie odbierał telefonu.',
            }),
        );

        renderWithProviders(<SchoolLessonDetailScreen />);

        // The badge carries the tone, the heading carries the sentence: colour
        // is never the only signal.
        expect(await screen.findByText('Nieobecność')).toBeTruthy();
        expect(screen.getByText('Nieobecność kursanta')).toBeTruthy();
        expect(screen.getByText('Kursant nie odbierał telefonu.')).toBeTruthy();
    });

    it('shows the number itself, so it reads even when the dialler will not open', async () => {
        mockedFetchSchoolLesson.mockResolvedValue(lesson());

        renderWithProviders(<SchoolLessonDetailScreen />);

        expect(await screen.findByText('+48 501 630 640')).toBeTruthy();
        expect(screen.getByText('anna@example.com')).toBeTruthy();
    });

    it('says so when the learner left no way to be reached', async () => {
        mockedFetchSchoolLesson.mockResolvedValue(
            lesson({ studentPhone: '', studentEmail: '' }),
        );

        renderWithProviders(<SchoolLessonDetailScreen />);

        expect(
            await screen.findByText(
                'Kursant nie ma zapisanych danych kontaktowych.',
            ),
        ).toBeTruthy();
    });

    it('hides the closing actions when the backend allows neither', async () => {
        mockedFetchSchoolLesson.mockResolvedValue(lesson());

        renderWithProviders(<SchoolLessonDetailScreen />);

        expect(await screen.findByText('Anna Kowalska')).toBeTruthy();
        expect(screen.queryByText('Zakończ jazdę')).toBeNull();
        expect(screen.queryByText('Kursant się nie stawił')).toBeNull();
    });

    it('offers the closing action the backend allows', async () => {
        mockedFetchSchoolLesson.mockResolvedValue(
            lesson({ canComplete: true }),
        );

        renderWithProviders(<SchoolLessonDetailScreen />);

        expect(await screen.findByText('Zakończ jazdę')).toBeTruthy();
    });

    it('links to the official record only once the lesson is closed', async () => {
        mockedFetchSchoolLesson.mockResolvedValue(lesson());

        renderWithProviders(<SchoolLessonDetailScreen />);

        expect(await screen.findByText('Anna Kowalska')).toBeTruthy();
        expect(screen.queryByText('Karta zajęć i podpisy')).toBeNull();
    });

    it('opens the official record for a completed lesson', async () => {
        mockedFetchSchoolLesson.mockResolvedValue(
            lesson({ status: 'completed', completedByName: 'Adam Instruktor' }),
        );

        renderWithProviders(<SchoolLessonDetailScreen />);

        fireEvent.press(await screen.findByText('Karta zajęć i podpisy'));

        expect(mockPush).toHaveBeenCalledWith('/szkola/dokumentacja/lesson-1');
    });

    // QA-MOBILE-029: a notification or a saved link can make this screen the
    // root of the stack, with no back arrow, and the backend answers 404 for a
    // colleague's lesson. Retrying that never succeeds, so the error state has
    // to lead somewhere.
    it('offers a way back when the lesson cannot be loaded at all', async () => {
        mockedFetchSchoolLesson.mockRejectedValue(new Error('404'));

        renderWithProviders(<SchoolLessonDetailScreen />);

        expect(
            await screen.findByText('Nie udało się wczytać tej jazdy.'),
        ).toBeTruthy();
        fireEvent.press(screen.getByText('Wróć do listy jazd'));

        await waitFor(() => {
            expect(mockReplace).toHaveBeenCalledWith('/szkola/jazdy');
        });
    });
});
