import { LESSON_FILTERS } from '@/features/lessons/lessonFilters';
import { renderWithProviders, screen } from '@/test';

import { InstructorDashboard } from './InstructorDashboard';
import { schoolDashboardSchema } from './dashboardApi';

const ZERO_SUMMARY = {
    students: {
        activeStudents: 0,
        newStudentsThisMonth: 0,
        unassignedActiveStudents: 0,
    },
    staff: { totalCount: 0, presentCount: 0, absentCount: 0, pendingCount: 0 },
    vehicles: {
        allCount: 0,
        availableCount: 0,
        inServiceCount: 0,
        retiredCount: 0,
    },
    reviews: {
        averageRating: 0,
        passRate: 0,
        allCount: 0,
        publicCount: 0,
        pendingCount: 0,
        hiddenCount: 0,
    },
};

const LESSON = {
    uuid: 'l-1',
    date: '2026-07-15',
    startTime: '09:00:00',
    endTime: '10:30:00',
    studentName: 'Jan Kowalski',
    category: 'B',
    topicLabel: 'Jazda w ruchu miejskim',
};

const makeData = (overrides: {
    myTodayLessons?: unknown[];
    myPendingLessons?: unknown[];
}) =>
    schoolDashboardSchema.parse({
        ...ZERO_SUMMARY,
        myTodayLessons: overrides.myTodayLessons ?? [],
        myPendingLessons: overrides.myPendingLessons ?? [],
    });

describe('InstructorDashboard', () => {
    it("renders today's lessons with time and student", () => {
        renderWithProviders(
            <InstructorDashboard
                data={makeData({ myTodayLessons: [LESSON] })}
            />,
        );

        expect(screen.getByText('Jan Kowalski')).toBeTruthy();
        expect(screen.getByText('09:00')).toBeTruthy();
        expect(
            screen.getByText('kat. B · Jazda w ruchu miejskim'),
        ).toBeTruthy();
    });

    it('shows an empty note when there are no lessons today', () => {
        renderWithProviders(<InstructorDashboard data={makeData({})} />);

        expect(screen.getByText('Brak jazd na dziś.')).toBeTruthy();
        // The pending group is hidden when empty.
        expect(screen.queryByText('Do rozliczenia')).toBeNull();
    });

    it('shows the pending-completion group only when there are pending lessons', () => {
        renderWithProviders(
            <InstructorDashboard
                data={makeData({ myPendingLessons: [LESSON] })}
            />,
        );

        expect(screen.getByText('Do rozliczenia')).toBeTruthy();
        // The past lesson's date is shown for pending items.
        expect(screen.getByText('15.07.2026')).toBeTruthy();
    });

    it('names the pending-completion group after the lesson list filter for the same query (QA-MOBILE-005)', () => {
        // myPendingLessons and the "settlement" filter both ask the backend
        // for status=SCHEDULED, scope=past. They must share a label, or the
        // dashboard and the lesson list read as two unrelated backlogs.
        const settlementFilter = LESSON_FILTERS.find(
            (option) => option.key === 'settlement',
        );

        renderWithProviders(
            <InstructorDashboard
                data={makeData({ myPendingLessons: [LESSON] })}
            />,
        );

        expect(settlementFilter?.label).toBe('Do rozliczenia');
        expect(screen.getByText(settlementFilter!.label)).toBeTruthy();
    });
});
