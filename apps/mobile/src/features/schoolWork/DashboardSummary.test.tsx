import { buildSchoolPolicy, renderWithProviders, screen } from '@/test';

import { DashboardSummary, canSeeDashboardSummary } from './DashboardSummary';
import { schoolDashboardSchema } from './dashboardApi';

const DATA = schoolDashboardSchema.parse({
    students: {
        activeStudents: 42,
        newStudentsThisMonth: 5,
        unassignedActiveStudents: 3,
    },
    staff: { totalCount: 8, presentCount: 7, absentCount: 1, pendingCount: 2 },
    vehicles: {
        allCount: 6,
        availableCount: 4,
        inServiceCount: 1,
        retiredCount: 1,
    },
    reviews: {
        averageRating: 4.75,
        passRate: 83,
        allCount: 30,
        publicCount: 25,
        pendingCount: 2,
        hiddenCount: 3,
    },
    myTodayLessons: [],
    myPendingLessons: [],
});

describe('DashboardSummary', () => {
    it('shows only the cards the permissions allow', () => {
        const { capabilities } = buildSchoolPolicy(['students:view']);

        renderWithProviders(
            <DashboardSummary capabilities={capabilities} data={DATA} />,
        );

        expect(screen.getByText('Aktywni kursanci')).toBeTruthy();
        expect(screen.queryByText('Kadra')).toBeNull();
        expect(screen.queryByText('Dostępne pojazdy')).toBeNull();
        expect(screen.queryByText('Średnia ocena')).toBeNull();
    });

    it('shows every manager card when all view permissions are present', () => {
        const { capabilities } = buildSchoolPolicy([
            'students:view',
            'staff:view',
            'vehicles:view',
            'reviews:view',
        ]);

        renderWithProviders(
            <DashboardSummary capabilities={capabilities} data={DATA} />,
        );

        expect(screen.getByText('Aktywni kursanci')).toBeTruthy();
        expect(screen.getByText('Kadra')).toBeTruthy();
        expect(screen.getByText('Dostępne pojazdy')).toBeTruthy();
        expect(screen.getByText('Średnia ocena')).toBeTruthy();
    });

    it('renders nothing when no section is viewable (e.g. a pure instructor)', () => {
        const { capabilities } = buildSchoolPolicy(['lessons:view']);

        renderWithProviders(
            <DashboardSummary capabilities={capabilities} data={DATA} />,
        );

        expect(screen.queryByText('Aktywni kursanci')).toBeNull();
        expect(screen.queryByText('Kadra')).toBeNull();
    });
});

describe('canSeeDashboardSummary', () => {
    it('is true when any summary section is viewable, false for a pure instructor', () => {
        expect(
            canSeeDashboardSummary(
                buildSchoolPolicy(['students:view']).capabilities,
            ),
        ).toBe(true);
        // Gates the (heavier) dashboard fetch away from users who see no cards.
        expect(
            canSeeDashboardSummary(
                buildSchoolPolicy(['lessons:view']).capabilities,
            ),
        ).toBe(false);
    });
});
