import { saveTokens } from '@/lib/auth/storage';
import { mockFetchJson, parseFixture } from '@/test';

import { fetchSchoolDashboard, schoolDashboardSchema } from './dashboardApi';

const RAW_SUMMARY = {
    students: {
        activeStudents: 42,
        newStudentsThisMonth: 5,
        unassignedActiveStudents: 3,
    },
    staff: {
        totalCount: 8,
        presentCount: 7,
        absentCount: 1,
        pendingCount: 2,
    },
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
        latestReviews: [{ uuid: 'r-1' }],
    },
    myTodayLessons: [
        {
            uuid: 'l-1',
            date: '2026-07-15',
            startTime: '09:00:00',
            endTime: '10:30:00',
            studentName: 'Jan Kowalski',
            category: 'B',
            topicLabel: 'Jazda w ruchu miejskim',
            // Extra lesson fields the backend sends are stripped.
            canComplete: true,
            instructorName: 'Anna Nowak',
        },
    ],
    myPendingLessons: [],
};

describe('schoolDashboardSchema', () => {
    it('parses the summary sections and strips the rest of the payload', () => {
        const parsed = parseFixture(schoolDashboardSchema, {
            ...RAW_SUMMARY,
            // Sections D02 does not render come down too; they must be dropped,
            // not fail the parse.
            upcomingLessons: [{ uuid: 'l-1' }],
            finances: [{ month: 'sty', fullMonth: 'styczeń', revenue: 0 }],
            pricing: { totalOffersCount: 3 },
            myAvailability: {},
        });

        expect(parsed.students.activeStudents).toBe(42);
        expect(parsed.reviews.averageRating).toBe(4.75);
        // latestReviews is stripped from within the reviews section.
        expect('latestReviews' in parsed.reviews).toBe(false);
        // Unknown top-level keys are stripped.
        expect('upcomingLessons' in parsed).toBe(false);
        // Instructor lessons keep only the compact fields; action flags stripped.
        expect(parsed.myTodayLessons).toHaveLength(1);
        expect(parsed.myTodayLessons[0]?.studentName).toBe('Jan Kowalski');
        expect('canComplete' in (parsed.myTodayLessons[0] ?? {})).toBe(false);
    });
});

describe('fetchSchoolDashboard', () => {
    it('fetches the dashboard for a school uuid', async () => {
        await saveTokens('access-1', 'refresh-1');
        const fetchMock = mockFetchJson(RAW_SUMMARY);

        const dashboard = await fetchSchoolDashboard('school-1');

        expect(fetchMock.mock.calls[0]?.[0]).toContain(
            '/api/v1/schools/memberships/school-1/dashboard/',
        );
        expect(dashboard.staff.totalCount).toBe(8);
    });
});
