import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from 'react';
import { router } from 'expo-router';

import { useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';

import { ApiError } from '@/lib/api/client';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { tabRoutes } from '@/lib/routes';

import {
    getActiveSchoolUuid,
    setActiveSchoolUuid,
} from './activeSchoolStorage';
import { fetchMyMemberships, type SchoolMembership } from './api';

// loading: memberships or the persisted selection are still resolving. no-school:
// not active staff anywhere. error: the request failed without being an auth error.
// ready: at least one active membership.
type ActiveSchoolStatus = 'loading' | 'no-school' | 'error' | 'ready';

type RevokedSchool = { uuid: string; name: string };

type ActiveSchoolValue = {
    status: ActiveSchoolStatus;
    memberships: SchoolMembership[];
    activeSchool: SchoolMembership | null;
    setActiveSchool: (uuid: string) => void;
    refetch: () => void;
    // Set when access to the school the user was working in
    // disappeared, so the hub can say what happened instead of silently
    // showing another school's numbers under the same screen.
    revokedSchool: RevokedSchool | null;
    dismissRevokedSchool: () => void;
};

const ActiveSchoolContext = createContext<ActiveSchoolValue | null>(null);

// A revoked membership drops out of the list, but nothing asks for it again on its
// own, so a long-lived token would keep rendering the old school. Any school-scoped
// 403 or 404 triggers a re-read, not a revoke: a missing resource answers 404 too.
const looksLikeLostAccess = (error: unknown): boolean =>
    error instanceof ApiError && (error.status === 403 || error.status === 404);

export function ActiveSchoolProvider({ children }: { children: ReactNode }) {
    const queryClient = useQueryClient();
    const membershipsQuery = useQuery({
        queryKey: keys.memberships.all,
        queryFn: fetchMyMemberships,
    });
    useAuthErrorSignOut(membershipsQuery.error);

    // The persisted selection loads async on mount; until it does we hold
    // `selectedUuid` as undefined and fall back to the first membership.
    const [selectedUuid, setSelectedUuid] = useState<string | null>(null);
    const [storageLoaded, setStorageLoaded] = useState(false);
    const [revokedSchool, setRevokedSchool] = useState<RevokedSchool | null>(
        null,
    );
    useEffect(() => {
        // A refused read means no school remembered, never wait forever: the same
        // missing catch as the session provider held the whole app on a blank
        // screen. Falling back to the first membership is what a fresh install does.
        getActiveSchoolUuid()
            .then(setSelectedUuid)
            .catch(() => setSelectedUuid(null))
            .finally(() => setStorageLoaded(true));
    }, []);

    // Memoised because the fallback allocates a new array on every render, and
    // an effect below depends on what this feeds: without it the dependency
    // changed every time and the effect ran on renders that changed nothing.
    const memberships = useMemo(
        () => membershipsQuery.data ?? [],
        [membershipsQuery.data],
    );

    // Resolve the active school: the persisted pick if it is still an active
    // membership, otherwise the first one (recovers from a removed/renamed
    // school). null when the user has no memberships.
    const activeSchool =
        memberships.find((m) => m.uuid === selectedUuid) ??
        memberships[0] ??
        null;

    const refetch = useCallback(() => {
        void queryClient.refetchQueries({ queryKey: keys.memberships.all });
    }, [queryClient]);

    // Re-read the memberships whenever a school-scoped request says no. The
    // memberships query itself is skipped so a failure there cannot feed
    // itself, and an already-running refetch is not queued behind another.
    const isFetchingMemberships = membershipsQuery.isFetching;
    useEffect(() => {
        return queryClient.getQueryCache().subscribe((event) => {
            if ((event.query.queryKey as QueryKey)[0] === 'memberships') return;
            if (!looksLikeLostAccess(event.query.state.error)) return;
            if (isFetchingMemberships) return;
            void queryClient.refetchQueries({ queryKey: keys.memberships.all });
        });
    }, [queryClient, isFetchingMemberships]);

    // Being pushed out of a school is a change of context, not a sign-out, so what
    // must not survive is the old school's cached data. `dismissTo` rather than
    // `replace`: the revoke is usually detected on a pushed subscreen.
    const lastActive = useRef<SchoolMembership | null>(null);
    useEffect(() => {
        const previous = lastActive.current;
        lastActive.current = activeSchool;

        if (!previous || previous.uuid === activeSchool?.uuid) return;
        if (memberships.some((m) => m.uuid === previous.uuid)) return;

        queryClient.removeQueries({
            predicate: (query) => query.queryKey.includes(previous.uuid),
        });
        setRevokedSchool({ uuid: previous.uuid, name: previous.schoolName });
        router.dismissTo(tabRoutes.work.format());
    }, [activeSchool, memberships, queryClient]);

    // The state is adjusted during render and only the write to storage stays in
    // an effect. Doing both in the effect committed one render where the
    // provider still named the old school, and every reader fetched for it.
    const diverged =
        storageLoaded && activeSchool && activeSchool.uuid !== selectedUuid;
    if (diverged) {
        setSelectedUuid(activeSchool.uuid);
    }
    useEffect(() => {
        if (storageLoaded && activeSchool) {
            void setActiveSchoolUuid(activeSchool.uuid);
        }
    }, [storageLoaded, activeSchool]);

    const setActiveSchool = (uuid: string) => {
        setSelectedUuid(uuid);
        void setActiveSchoolUuid(uuid);
        setRevokedSchool(null);
    };

    const status: ActiveSchoolStatus = membershipsQuery.isLoading
        ? 'loading'
        : membershipsQuery.isError
          ? 'error'
          : !storageLoaded
            ? 'loading'
            : memberships.length === 0
              ? 'no-school'
              : 'ready';

    return (
        <ActiveSchoolContext.Provider
            value={{
                status,
                memberships,
                activeSchool,
                setActiveSchool,
                refetch,
                revokedSchool,
                dismissRevokedSchool: () => setRevokedSchool(null),
            }}
        >
            {children}
        </ActiveSchoolContext.Provider>
    );
}

export function useActiveSchool(): ActiveSchoolValue {
    const ctx = useContext(ActiveSchoolContext);
    if (!ctx) {
        throw new Error(
            'useActiveSchool must be used within an ActiveSchoolProvider',
        );
    }
    return ctx;
}
