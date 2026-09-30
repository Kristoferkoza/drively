import { useActiveSchool } from '@/features/memberships/ActiveSchoolProvider';
import { fetchSchoolMembershipDetail } from '@/features/memberships/api';
import {
    fetchSchoolDashboard,
    type SchoolDashboard,
} from '@/features/schoolWork/dashboardApi';
import { renderWithProviders, screen, waitFor } from '@/test';

import SchoolWorkScreen from '../../app/(app)/(tabs)/praca';

/*
 * What the work hub may say, and to whom. The backend zeroes rather than withholds, so a
 * dropped capability guard does not fail loudly: it renders "AKTYWNA KADRA 0 z 0", a school
 * with no staff.
 */
jest.mock('expo-router', () => ({
    Stack: { Screen: () => null },
    router: { push: jest.fn() },
}));

jest.mock('@/features/memberships/ActiveSchoolProvider', () => ({
    useActiveSchool: jest.fn(),
}));

jest.mock('@/features/schoolWork/dashboardApi', () => ({
    fetchSchoolDashboard: jest.fn(),
}));

jest.mock('@/features/memberships/api', () => ({
    fetchSchoolMembershipDetail: jest.fn(),
}));

jest.mock('@/features/schoolWork/SchoolSwitcher', () => ({
    SchoolSwitcher: () => null,
}));

const activeSchool = useActiveSchool as jest.MockedFunction<
    typeof useActiveSchool
>;
const dashboard = fetchSchoolDashboard as jest.MockedFunction<
    typeof fetchSchoolDashboard
>;
const membership = fetchSchoolMembershipDetail as jest.MockedFunction<
    typeof fetchSchoolMembershipDetail
>;

const payload = (value: unknown) => value as never;

/** Every module the hub can link to, so a missing row is about capability. */
const MODULES = [
    'students',
    'staff',
    'vehicles',
    'quality',
    'lessons',
    'finances',
].map((key) => ({
    key,
    slug: key,
    label: key,
    platforms: ['mobile'],
}));

/**
 * The capability object the backend sends, built from the shorthand: `hasCapability` reads
 * nested modules and actions, so a flat string list would make every check pass falsely.
 */
const capabilitiesFrom = (granted: string[]) => {
    const modules: Record<string, { view: boolean; manage: boolean }> = {};
    const actions: Record<string, boolean> = {};

    for (const entry of granted) {
        const [scope = '', name = ''] = entry.split(':');
        if (scope === 'action') {
            actions[name] = true;
            continue;
        }
        modules[scope] = {
            view: true,
            manage: modules[scope]?.manage || name === 'manage',
        };
    }

    return { modules, actions };
};

const school = (capabilities: string[], canTeachLessons = false) => ({
    uuid: 'school-1',
    schoolName: 'OSK Testowa',
    capabilities: capabilitiesFrom(capabilities),
    modules: MODULES,
    permissions: { canTeachLessons },
});

const mockSchool = (capabilities: string[], canTeachLessons = false) => {
    activeSchool.mockReturnValue(
        payload({
            status: 'ready',
            activeSchool: school(capabilities, canTeachLessons),
            memberships: [school(capabilities, canTeachLessons)],
            revokedSchool: null,
            refetch: jest.fn(),
        }),
    );
};

/**
 * Real counts everywhere, so a passing test proves
 * the capability check ran.
 */
const DASHBOARD = {
    students: {
        activeStudents: 42,
        newStudentsThisMonth: 3,
        unassignedActiveStudents: 0,
    },
    staff: { totalCount: 10, presentCount: 8, absentCount: 2, pendingCount: 0 },
    vehicles: {
        allCount: 6,
        availableCount: 5,
        inServiceCount: 0,
        retiredCount: 1,
    },
    reviews: {
        averageRating: 4.6,
        passRate: 71,
        allCount: 12,
        publicCount: 12,
        pendingCount: 0,
        hiddenCount: 0,
    },
    myTodayLessons: [],
    myPendingLessons: [],
} as unknown as SchoolDashboard;

const lesson = (uuid: string, date: string) => ({
    uuid,
    date,
    startTime: '08:00',
    endTime: '09:30',
    studentName: 'Anna Kowalska',
    category: 'B',
    topicLabel: 'Jazda w mieście',
});

beforeEach(() => {
    jest.clearAllMocks();
    dashboard.mockResolvedValue(DASHBOARD);
    // `SchoolFacts` reads this one straight through, so an empty object here
    // crashes the screen before any assertion gets to run.
    membership.mockResolvedValue(
        payload({
            categories: [],
            city: 'Warszawa',
            street: 'Prosta 1',
            postalCode: '00-001',
            registryNumber: '00000000',
            isRegistryVerified: true,
            rating: 4.6,
            reviewCount: 12,
        }),
    );
});

describe('the header states only the numbers this membership may see', () => {
    it('shows the roster count to somebody who may see the roster', async () => {
        mockSchool(['students:view', 'staff:view', 'vehicles:view']);

        renderWithProviders(<SchoolWorkScreen />);

        expect(await screen.findByText('8 z 10')).toBeTruthy();
    });

    it('withholds the roster count from somebody who may not', async () => {
        // The backend sends `staff.totalCount: 10` either way, so without the
        // guard this renders "8 z 10" to a manager who may not see the staff.
        mockSchool(['students:view']);

        renderWithProviders(<SchoolWorkScreen />);

        expect(await screen.findByText('42')).toBeTruthy();
        expect(screen.queryByText('8 z 10')).toBeNull();
        expect(screen.queryByText('5 z 6')).toBeNull();
    });

    it('withholds the fleet count from somebody who may not see vehicles', async () => {
        mockSchool(['students:view', 'staff:view']);

        renderWithProviders(<SchoolWorkScreen />);

        expect(await screen.findByText('8 z 10')).toBeTruthy();
        expect(screen.queryByText('5 z 6')).toBeNull();
    });
});

describe('the rows that ask for a decision follow the same rule', () => {
    it('names learners with no instructor to somebody who may see students', async () => {
        dashboard.mockResolvedValue({
            ...DASHBOARD,
            students: { ...DASHBOARD.students, unassignedActiveStudents: 3 },
        });
        mockSchool(['students:view']);

        renderWithProviders(<SchoolWorkScreen />);

        expect(
            await screen.findByText('3 kursanci bez instruktora'),
        ).toBeTruthy();
    });

    it('says nothing about them to somebody who may not', async () => {
        dashboard.mockResolvedValue({
            ...DASHBOARD,
            students: { ...DASHBOARD.students, unassignedActiveStudents: 3 },
        });
        // `staff:view`, not `lessons:view`: the dashboard is fetched only for
        // somebody who may see at least one of its summaries, so a pure
        // instructor would prove nothing here beyond the request not going out.
        mockSchool(['staff:view']);

        renderWithProviders(<SchoolWorkScreen />);

        expect(await screen.findByText('8 z 10')).toBeTruthy();
        expect(screen.queryByText('3 kursanci bez instruktora')).toBeNull();
    });

    it('declines the noun with the count', async () => {
        // Polish agrees the noun with the number, and this row is built from
        // `plural()` rather than from a bare "kursantów".
        dashboard.mockResolvedValue({
            ...DASHBOARD,
            students: { ...DASHBOARD.students, unassignedActiveStudents: 1 },
        });
        mockSchool(['students:view']);

        renderWithProviders(<SchoolWorkScreen />);

        expect(
            await screen.findByText('1 kursant bez instruktora'),
        ).toBeTruthy();
    });

    it('does not ask a reader who may only view reviews to check them', async () => {
        dashboard.mockResolvedValue({
            ...DASHBOARD,
            reviews: { ...DASHBOARD.reviews, pendingCount: 2 },
        });
        // `staff:view` alongside, so the settled header proves the dashboard
        // arrived before the absence is read.
        mockSchool(['reviews:view', 'staff:view']);

        renderWithProviders(<SchoolWorkScreen />);

        expect(await screen.findByText('8 z 10')).toBeTruthy();
        expect(screen.queryByText('2 opinie do sprawdzenia')).toBeNull();
    });

    it('asks whoever manages reviews to check the waiting ones', async () => {
        dashboard.mockResolvedValue({
            ...DASHBOARD,
            reviews: { ...DASHBOARD.reviews, pendingCount: 2 },
        });
        mockSchool(['reviews:manage']);

        renderWithProviders(<SchoolWorkScreen />);

        expect(await screen.findByText('2 opinie do sprawdzenia')).toBeTruthy();
    });

    it('leaves out a row whose count is zero', async () => {
        mockSchool(['students:view', 'staff:view', 'vehicles:view']);

        renderWithProviders(<SchoolWorkScreen />);

        await waitFor(() => expect(dashboard).toHaveBeenCalled());
        expect(screen.queryByText(/bez instruktora/)).toBeNull();
        expect(screen.queryByText(/w serwisie/)).toBeNull();
    });
});

describe('the heavier request', () => {
    it('is not made for a member who may see none of it', async () => {
        // Neither a summary capability nor `canTeachLessons`: the dashboard
        // carries only those two blocks, so fetching it would spend a request
        // and a spinner on a payload this member cannot be shown.
        mockSchool(['chat:view']);

        renderWithProviders(<SchoolWorkScreen />);

        await waitFor(() => expect(membership).toHaveBeenCalled());
        expect(dashboard).not.toHaveBeenCalled();
    });
});

describe("the instructor's own day", () => {
    it('lists a lesson still open from a day that has passed', async () => {
        dashboard.mockResolvedValue({
            ...DASHBOARD,
            myPendingLessons: [lesson('l-1', '2020-01-02')],
        });
        // No summary capability at all: an instructor sees their own day
        // because `canTeachLessons` alone is enough to fetch the dashboard.
        mockSchool([], true);

        renderWithProviders(<SchoolWorkScreen />);

        expect(await screen.findByText(/Anna Kowalska/)).toBeTruthy();
    });

    it('shows no lesson group when the instructor has none', async () => {
        mockSchool([], true);

        renderWithProviders(<SchoolWorkScreen />);

        await waitFor(() => expect(dashboard).toHaveBeenCalled());
        expect(screen.queryByText(/Anna Kowalska/)).toBeNull();
    });
});
