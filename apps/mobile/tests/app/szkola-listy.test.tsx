import { type ReactNode } from 'react';

import { fetchOutstandingDocumentation } from '@/features/documentation/api';
import { fetchOfficeTasks } from '@/features/operations/officeTasks';
import { fetchSchoolReviews } from '@/features/reviews/api';
import { fetchSchoolStaff } from '@/features/staff/api';
import { fetchSchoolStudentsWaitingInstructor } from '@/features/students/api';
import { fetchSchoolVehicles } from '@/features/vehicles/api';
import { fireEvent, renderWithProviders, screen, waitFor } from '@/test';

import SchoolOutstandingDocumentationScreen from '../../app/(app)/szkola/dokumentacja-zalegla';
import SchoolStaffScreen from '../../app/(app)/szkola/kadra';
import SchoolWaitingStudentsScreen from '../../app/(app)/szkola/kursanci-oczekujacy';
import SchoolReviewsScreen from '../../app/(app)/szkola/opinie';
import SchoolVehiclesScreen from '../../app/(app)/szkola/pojazdy/index';
import SchoolOfficeTasksScreen from '../../app/(app)/szkola/zadania';

/*
 * The six school lists on a virtualized list, proved to render at all: moving rows, refresh
 * and surfaces onto a `FlatList` can blank a screen while `tsc` and ESLint stay green.
 * One row visible, and the empty state when there are none.
 */
jest.mock('expo-router', () => ({
    Stack: { Screen: () => null },
    router: { push: jest.fn() },
}));

jest.mock('@/features/memberships/SchoolGate', () => ({
    useSchoolAccess: () => ({
        activeSchool: { uuid: 'school-1', schoolName: 'OSK Testowa' },
        schoolUuid: 'school-1',
        allowed: true,
        status: 'ready',
        refetch: jest.fn(),
    }),
    SchoolGate: ({ children }: { children: ReactNode }) => children,
}));

jest.mock('@/features/staff/api', () => ({ fetchSchoolStaff: jest.fn() }));
jest.mock('@/features/reviews/api', () => ({ fetchSchoolReviews: jest.fn() }));
jest.mock('@/features/students/api', () => ({
    fetchSchoolStudentsWaitingInstructor: jest.fn(),
}));
jest.mock('@/features/documentation/api', () => ({
    fetchOutstandingDocumentation: jest.fn(),
}));
jest.mock('@/features/vehicles/api', () => ({
    fetchSchoolVehicles: jest.fn(),
}));
jest.mock('@/features/operations/officeTasks', () => ({
    fetchOfficeTasks: jest.fn(),
    setOfficeTaskDone: jest.fn(),
}));
jest.mock('@/features/operations/OfficeTaskForm', () => ({
    OfficeTaskForm: () => null,
}));

const mocked = <T extends (...args: never[]) => unknown>(fn: T) =>
    fn as jest.MockedFunction<T>;

const staff = mocked(fetchSchoolStaff);
const reviews = mocked(fetchSchoolReviews);
const waiting = mocked(fetchSchoolStudentsWaitingInstructor);
const documentation = mocked(fetchOutstandingDocumentation);
const vehicles = mocked(fetchSchoolVehicles);
const officeTasks = mocked(fetchOfficeTasks);

const payload = (value: unknown) => value as never;

describe('the school lists render their rows', () => {
    it('shows a staff member on the roster', async () => {
        staff.mockResolvedValue(
            payload({
                items: [
                    {
                        uuid: 'u-1',
                        firstName: 'Anna',
                        lastName: 'Kowalska',
                        email: 'anna@example.test',
                        dataScope: 'SCHOOL',
                        membershipStatus: 'active',
                    },
                ],
                totalCount: 1,
                pendingRequestsCount: 0,
            }),
        );

        renderWithProviders(<SchoolStaffScreen />);

        expect(await screen.findByText(/Anna Kowalska/)).toBeTruthy();
    });

    it('shows a review', async () => {
        reviews.mockResolvedValue(
            payload({
                items: [
                    {
                        uuid: 'r-1',
                        authorName: 'Jan Nowak',
                        authorAvatarUrl: null,
                        category: 'B',
                        categoryName: 'Prawo jazdy kat. B',
                        rating: 5,
                        date: '2026-08-01',
                        comment: 'Świetna szkoła.',
                        status: 'PUBLIC',
                        statusLabel: 'Opublikowana',
                    },
                ],
                totalCount: 1,
                summary: {
                    averageRating: 5,
                    allCount: 1,
                    publicCount: 1,
                    pendingCount: 0,
                    hiddenCount: 0,
                    ratingCounts: [],
                    categoryCounts: [],
                },
            }),
        );

        renderWithProviders(<SchoolReviewsScreen />);

        expect(await screen.findByText('Świetna szkoła.')).toBeTruthy();
    });

    it('shows a learner waiting for an instructor', async () => {
        waiting.mockResolvedValue(
            payload({
                items: [
                    {
                        uuid: 's-1',
                        fullName: 'Piotr Zieliński',
                        category: 'B',
                        courseLabel: 'Kurs kat. B',
                        waitingSince: '2026-08-01',
                        waitingDays: 12,
                        waitingForLabel: 'Czeka na instruktora',
                        actionHint: 'Przypisz instruktora',
                    },
                ],
                totalCount: 1,
            }),
        );

        renderWithProviders(<SchoolWaitingStudentsScreen />);

        expect(await screen.findByText(/Piotr Zieliński/)).toBeTruthy();
    });

    it('shows an outstanding documentation entry', async () => {
        documentation.mockResolvedValue(
            payload({
                count: 1,
                results: [
                    {
                        lesson_uuid: 'l-1',
                        lesson_date: '2026-08-20',
                        student_name: 'Maria Wójcik',
                        instructor_name: 'Adam Lewandowski',
                        due_level: 'OVERDUE',
                    },
                ],
            }),
        );

        renderWithProviders(<SchoolOutstandingDocumentationScreen />);

        expect(await screen.findByText(/Maria Wójcik/)).toBeTruthy();
    });

    it('asks for every overdue entry from the first filter after the whole queue', async () => {
        documentation.mockResolvedValue(payload({ count: 0, results: [] }));

        renderWithProviders(<SchoolOutstandingDocumentationScreen />);

        const tabs = await screen.findAllByRole('tab');
        expect(tabs).toHaveLength(4);
        expect(tabs[0]).toHaveTextContent('Wszystkie');
        expect(tabs[1]).toHaveTextContent('Wszystkie po terminie');

        fireEvent.press(screen.getByText('Wszystkie po terminie'));

        await waitFor(() =>
            expect(documentation).toHaveBeenLastCalledWith(
                'school-1',
                'OVERDUE',
            ),
        );
    });

    it('shows an office task', async () => {
        officeTasks.mockResolvedValue(
            payload({
                tasks: [
                    {
                        uuid: 't-1',
                        title: 'Zamówić nowe tablice',
                        note: '',
                        dueOn: null,
                        status: 'OPEN',
                        isOverdue: false,
                        assigneeName: '',
                        studentName: '',
                        completedAt: null,
                    },
                ],
                openCount: 1,
                overdueCount: 0,
            }),
        );

        renderWithProviders(<SchoolOfficeTasksScreen />);

        expect(await screen.findByText('Zamówić nowe tablice')).toBeTruthy();
    });

    it('shows a vehicle in the fleet', async () => {
        vehicles.mockResolvedValue(
            payload([
                {
                    uuid: 'v-1',
                    brand: 'Toyota',
                    model: 'Yaris',
                    year: 2022,
                    registrationNumber: 'WA 12345',
                    licenseCategory: 'B',
                    licenseCategoryName: 'Prawo jazdy kat. B',
                    transmission: 'MANUAL',
                    status: 'ACTIVE',
                    inspectionValidUntil: '2099-12-31',
                    insuranceValidUntil: '2099-12-31',
                    autocascoValidUntil: null,
                    serviceNotes: '',
                    isActive: true,
                    updatedAt: '2026-10-20T09:15:00.123456+02:00',
                    scheduledLessonsCount: 0,
                    completedLessonsCount: 0,
                },
            ]),
        );

        renderWithProviders(<SchoolVehiclesScreen />);

        expect(await screen.findByText('Toyota Yaris · 2022')).toBeTruthy();
    });
});

describe('the school lists still have an empty state', () => {
    it('says the roster is empty rather than showing nothing', async () => {
        staff.mockResolvedValue(
            payload({ items: [], totalCount: 0, pendingRequestsCount: 0 }),
        );

        renderWithProviders(<SchoolStaffScreen />);

        await waitFor(() =>
            expect(screen.getByText('Brak pracowników')).toBeTruthy(),
        );
    });

    it('says the fleet is empty rather than showing nothing', async () => {
        vehicles.mockResolvedValue(payload([]));

        renderWithProviders(<SchoolVehiclesScreen />);

        await waitFor(() =>
            expect(screen.getByText('Brak pojazdów')).toBeTruthy(),
        );
    });
});
