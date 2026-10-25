import { Pressable, Text as RNText } from 'react-native';

import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import { fetchValidated } from '@/lib/api/client';
import { saveTokens } from '@/lib/auth/storage';
import { keys } from '@/lib/query/keys';
import {
    createTestQueryClient,
    fakeResponse,
    fireEvent,
    mockFetch,
    mockFetchJson,
    renderWithProviders,
    screen,
    waitFor,
} from '@/test';

import { ActiveSchoolProvider, useActiveSchool } from './ActiveSchoolProvider';
import {
    getActiveSchoolUuid,
    setActiveSchoolUuid,
} from './activeSchoolStorage';

jest.mock('expo-router', () => ({
    router: { replace: jest.fn(), dismissTo: jest.fn() },
}));

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { router } = require('expo-router') as {
    router: { replace: jest.Mock; dismissTo: jest.Mock };
};

// The session serializer also emits server-resolved
// authorization; empty permissions resolve to no attributes and a custom label.
const EMPTY_AUTHORIZATION = {
    dataScope: 'own',
    capabilities: { modules: {}, actions: {} },
    modules: [],
};
const SCHOOL_1 = {
    uuid: 'school-1',
    schoolName: 'OSK Alfa',
    city: 'Warszawa',
    permissions: {},
    ...EMPTY_AUTHORIZATION,
};
const SCHOOL_2 = {
    uuid: 'school-2',
    schoolName: 'OSK Beta',
    city: 'Kraków',
    permissions: {},
    ...EMPTY_AUTHORIZATION,
};

function Probe() {
    const {
        status,
        activeSchool,
        memberships,
        setActiveSchool,
        refetch,
        revokedSchool,
    } = useActiveSchool();
    return (
        <>
            <RNText>{`status:${status}`}</RNText>
            <RNText>{`active:${activeSchool?.uuid ?? '-'}`}</RNText>
            <RNText>{`count:${memberships.length}`}</RNText>
            <RNText>{`revoked:${revokedSchool?.name ?? '-'}`}</RNText>
            <Pressable onPress={() => setActiveSchool('school-2')}>
                <RNText>pick-2</RNText>
            </Pressable>
            <Pressable onPress={refetch}>
                <RNText>reload</RNText>
            </Pressable>
        </>
    );
}

// Stands in for any screen that reads school-scoped data. Its failure is the
// signal the provider reacts to, so the test drives the real path rather than
// calling the internals.
function SchoolScopedQuery({ schoolUuid }: { schoolUuid: string }) {
    useQuery({
        queryKey: keys.lessons.school(schoolUuid),
        queryFn: () =>
            fetchValidated(
                z.array(z.unknown()),
                `/api/v1/schools/memberships/${schoolUuid}/lessons/`,
            ),
        retry: false,
    });
    return null;
}

const seenValues: ReturnType<typeof useActiveSchool>[] = [];

function ValueProbe() {
    seenValues.push(useActiveSchool());
    return null;
}

function renderProvider() {
    return renderWithProviders(
        <ActiveSchoolProvider>
            <Probe />
        </ActiveSchoolProvider>,
    );
}

describe('ActiveSchoolProvider', () => {
    beforeEach(async () => {
        await saveTokens('access-1', 'refresh-1');
    });

    it('defaults to the first membership when nothing is persisted', async () => {
        mockFetchJson([SCHOOL_1, SCHOOL_2]);
        renderProvider();

        expect(await screen.findByText('status:ready')).toBeTruthy();
        expect(screen.getByText('active:school-1')).toBeTruthy();
        expect(screen.getByText('count:2')).toBeTruthy();
    });

    it('restores the persisted school when it is still a membership', async () => {
        await setActiveSchoolUuid('school-2');
        mockFetchJson([SCHOOL_1, SCHOOL_2]);
        renderProvider();

        expect(await screen.findByText('active:school-2')).toBeTruthy();
    });

    it('tells the next account on this device nothing about the previous one', async () => {
        // Sign out and sign in as somebody else on one phone. The
        // second account must not see the first account's school, and must not
        // be told it lost access to a school it never had.
        await setActiveSchoolUuid('school-1');
        mockFetchJson([SCHOOL_2]);
        renderProvider();

        expect(await screen.findByText('status:ready')).toBeTruthy();
        expect(screen.getByText('active:school-2')).toBeTruthy();
        expect(screen.getByText('revoked:-')).toBeTruthy();
        expect(router.dismissTo).not.toHaveBeenCalled();
    });

    it('recovers to the first school when the persisted one was removed', async () => {
        await setActiveSchoolUuid('school-gone');
        mockFetchJson([SCHOOL_1, SCHOOL_2]);
        renderProvider();

        expect(await screen.findByText('active:school-1')).toBeTruthy();
        // The stale selection is corrected in storage too.
        expect(await getActiveSchoolUuid()).toBe('school-1');
    });

    it('reports no-school when the user has no memberships', async () => {
        mockFetchJson([]);
        renderProvider();

        expect(await screen.findByText('status:no-school')).toBeTruthy();
        expect(screen.getByText('active:-')).toBeTruthy();
    });

    it('switches and persists the active school', async () => {
        mockFetchJson([SCHOOL_1, SCHOOL_2]);
        renderProvider();

        await screen.findByText('active:school-1');
        fireEvent.press(screen.getByText('pick-2'));

        expect(await screen.findByText('active:school-2')).toBeTruthy();
        expect(await getActiveSchoolUuid()).toBe('school-2');
    });

    it('drops a revoked school without signing the user out', async () => {
        // A revoke removes the school from the memberships list (the
        // backend returns active ones only). The user keeps the other school
        // and stays logged in, losing one school is a change of context.
        let memberships = [SCHOOL_1, SCHOOL_2];
        mockFetch(() => fakeResponse(memberships));
        renderProvider();

        await screen.findByText('active:school-1');

        memberships = [SCHOOL_2];
        fireEvent.press(screen.getByText('reload'));

        expect(await screen.findByText('active:school-2')).toBeTruthy();
        expect(await screen.findByText('revoked:OSK Alfa')).toBeTruthy();
        expect(screen.getByText('count:1')).toBeTruthy();
        // `dismissTo`, not `replace`, so a school subscreen pushed on top of the tab
        // navigator is unwound instead of leaving an orphaned hidden-tab entry that
        // a later navigate-up could land on with nothing to render.
        await waitFor(() =>
            expect(router.dismissTo).toHaveBeenCalledWith('/praca'),
        );
        expect(router.replace).not.toHaveBeenCalled();
    });

    it('keeps one context value while nothing it holds changes', async () => {
        // Every school screen reads this context, so a new object per render
        // re-rendered all of them whenever the provider did.
        mockFetchJson([SCHOOL_1, SCHOOL_2]);
        const client = createTestQueryClient();
        const tree = () => (
            <ActiveSchoolProvider>
                <Probe />
                <ValueProbe />
            </ActiveSchoolProvider>
        );
        const { rerender } = renderWithProviders(tree(), { client });

        await screen.findByText('status:ready');
        const settled = seenValues.at(-1);
        rerender(tree());

        expect(seenValues.at(-1)).toBe(settled);
    });

    it('says nothing when the active school merely changes by choice', async () => {
        // The notice must mean "you lost access", not "the school changed".
        mockFetchJson([SCHOOL_1, SCHOOL_2]);
        renderProvider();

        await screen.findByText('active:school-1');
        fireEvent.press(screen.getByText('pick-2'));

        await screen.findByText('active:school-2');
        expect(screen.getByText('revoked:-')).toBeTruthy();
        expect(router.replace).not.toHaveBeenCalled();
        expect(router.dismissTo).not.toHaveBeenCalled();
    });

    it('re-reads the memberships when a school-scoped request says no', async () => {
        // Nothing else asks for the list again, so without this a long-lived
        // token keeps rendering a school the backend has already closed.
        let membershipCalls = 0;
        mockFetch((url) => {
            if (url.endsWith('/lessons/')) {
                return fakeResponse({ detail: 'Nie znaleziono.' }, 404);
            }
            membershipCalls += 1;
            return fakeResponse([SCHOOL_1]);
        });

        // One client for both renders: the default wrapper builds a fresh one
        // per render, which would hide the refetch behind a remount.
        const client = createTestQueryClient();
        const { rerender } = renderWithProviders(
            <ActiveSchoolProvider>
                <Probe />
            </ActiveSchoolProvider>,
            { client },
        );

        await screen.findByText('active:school-1');
        const afterFirstLoad = membershipCalls;

        // The screen opens once the list has settled, which is the real
        // sequence: a request fails against a policy the client already holds.
        rerender(
            <ActiveSchoolProvider>
                <Probe />
                <SchoolScopedQuery schoolUuid="school-1" />
            </ActiveSchoolProvider>,
        );

        await waitFor(() =>
            expect(membershipCalls).toBeGreaterThan(afterFirstLoad),
        );
    });
});
