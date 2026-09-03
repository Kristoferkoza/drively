import { fetchMyCourses } from '@/features/courses/api';
import { useActiveSchool } from '@/features/memberships/ActiveSchoolProvider';
import { type SchoolMembership } from '@/features/memberships/api';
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
jest.mock('@/features/memberships/ActiveSchoolProvider', () => ({
    useActiveSchool: jest.fn(),
}));

const mockedCourses = fetchMyCourses as jest.MockedFunction<
    typeof fetchMyCourses
>;
const mockedActiveSchool = useActiveSchool as jest.MockedFunction<
    typeof useActiveSchool
>;

// A plain learner: no active staff membership anywhere, the default for every
// test in this file except the ones that are explicitly about staff.
const noSchool = {
    status: 'no-school' as const,
    memberships: [],
    activeSchool: null,
    setActiveSchool: jest.fn(),
    refetch: jest.fn(),
    revokedSchool: null,
    dismissRevokedSchool: jest.fn(),
};

const membership = (overrides: Partial<SchoolMembership> = {}) =>
    ({
        uuid: 'school-1',
        schoolName: 'OSK Fenix',
        ...overrides,
    }) as SchoolMembership;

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
    beforeEach(() => {
        mockedActiveSchool.mockReturnValue(noSchool);
    });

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

// Composed from what this person has, not from what they are called
// (mirrors the web home screen's block composition): active staff with no
// personal course are not a prospective learner, so the screen owes them a
// way to their work day instead of a course-enrollment prompt.
describe('staff without a course of their own', () => {
    beforeEach(() => {
        mockedCourses.mockResolvedValue([]);
        mockedActiveSchool.mockReturnValue({
            ...noSchool,
            status: 'ready',
            memberships: [membership()],
            activeSchool: membership(),
        });
    });

    it('never greets active staff as a learner', async () => {
        renderWithProviders(<HomeScreen />);

        expect(await screen.findByText('Twoja praca')).toBeTruthy();
        expect(screen.queryByText('Nie masz jeszcze kursu')).toBeNull();
    });

    it('points at the school instead', async () => {
        renderWithProviders(<HomeScreen />);

        expect(await screen.findByText('OSK Fenix')).toBeTruthy();
    });
});
