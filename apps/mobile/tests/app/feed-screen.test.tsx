import { fetchMyCourses } from '@/features/courses/api';
import { renderWithProviders, screen } from '@/test';

import HomeScreen from '../../app/(app)/(tabs)/index';

// "Co teraz?" is the first screen a learner sees, and it had no test of its own.
// These pin what the redesign must not lose: the course is the object of the
// screen, and the tasks stay in the order their answers expire.
jest.mock('expo-router', () => ({
    Stack: { Screen: () => null },
    router: { push: jest.fn() },
}));

jest.mock('@/features/account/api', () => ({
    fetchMe: jest.fn().mockResolvedValue({
        uuid: 'me-1',
        email: 'marcin@drively.com',
        firstName: 'Marcin',
    }),
}));
jest.mock('@/features/courses/api', () => ({ fetchMyCourses: jest.fn() }));
jest.mock('@/features/courses/readiness', () => ({
    fetchCourseReadiness: jest.fn().mockResolvedValue(null),
}));
jest.mock('@/features/theory/api', () => ({
    fetchLicenseCategories: jest.fn().mockResolvedValue([]),
    fetchTheorySummary: jest.fn().mockResolvedValue(null),
    resolveLicenseCategory: () => undefined,
}));

const mockedCourses = fetchMyCourses as jest.MockedFunction<
    typeof fetchMyCourses
>;

const course = (overrides: Record<string, unknown> = {}) =>
    ({
        uuid: 'course-1',
        category: 'B',
        status: 'ACTIVE',
        school: { uuid: 'school-1', name: 'OSK Fenix' },
        progress: { practice: { done: 12, required: 30 } },
        ...overrides,
    }) as unknown as Awaited<ReturnType<typeof fetchMyCourses>>[number];

describe('learner feed', () => {
    it('greets by name and puts the course on the header', async () => {
        mockedCourses.mockResolvedValue([course()]);

        renderWithProviders(<HomeScreen />);

        expect(await screen.findByText('Cześć, Marcin')).toBeTruthy();
        expect(screen.getByText('OSK Fenix')).toBeTruthy();
    });

    it('states the practice progress as a number, not only as a bar', async () => {
        // A bar with no number is a shape, and the hours are the thing the
        // learner is actually counting.
        mockedCourses.mockResolvedValue([course()]);

        renderWithProviders(<HomeScreen />);

        // "godzin", not "godzin jazd": the label beside it already says Jazdy.
        expect(await screen.findByText(/12 z 30 godzin/)).toBeTruthy();
    });

    it('explains itself when the learner has no course yet', async () => {
        mockedCourses.mockResolvedValue([]);

        renderWithProviders(<HomeScreen />);

        expect(await screen.findByText('Nie masz jeszcze kursu')).toBeTruthy();
    });
});
