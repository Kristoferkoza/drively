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

import { useQuery, useQueryClient } from '@tanstack/react-query';

import { ApiError } from '@/lib/api/client';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

import {
    getActiveSchoolUuid,
    setActiveSchoolUuid,
} from './activeSchoolStorage';
import { fetchMyMemberships, type SchoolMembership } from './api';

// - loading: memberships and/or the persisted selection are still resolving.
// - no-school: the user is not active staff at any school (learner-only).
// - error: the memberships request failed (not an auth error).
// - ready: at least one active membership; `activeSchool` is set.
type ActiveSchoolStatus = 'loading' | 'no-school' | 'error' | 'ready';

type RevokedSchool = { uuid: string; name: string };

type ActiveSchoolValue = {
    status: ActiveSchoolStatus;
    memberships: SchoolMembership[];
    activeSchool: SchoolMembership | null;
    setActiveSchool: (uuid: string) => void;
    refetch: () => void;
    // MOBP-01: set when access to the school the user was working in
    // disappeared, so the hub can say what happened instead of silently
    // showing another school's numbers under the same screen.
    revokedSchool: RevokedSchool | null;
    dismissRevokedSchool: () => void;
};

const ActiveSchoolContext = createContext<ActiveSchoolValue | null>(null);

// A revoked or suspended membership drops out of the memberships list (the
// backend returns active ones only), but nothing asks for that list again on
// its own, a long-lived mobile token would keep rendering the old school until
// the app restarts. Any school-scoped 403/404 is the signal that the client may
// be acting on a policy that no longer holds, so it re-reads the memberships
// and lets the list decide. It is not treated as proof of a revoke: a genuinely
// missing resource answers 404 too, and then the refetch simply confirms the
// membership is still there.
const looksLikeLostAccess = (error: unknown): boolean =>
    error instanceof ApiError && (error.status === 403 || error.status === 404);

export function ActiveSchoolProvider({ children }: { children: ReactNode }) {
    const queryClient = useQueryClient();
    const membershipsQuery = useQuery({
        queryKey: ['memberships'],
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
        // A refused read means "no school remembered", never "wait forever": the
        // same missing catch as the session provider held the whole app on a
        // blank screen when the keystore failed (L26-MOB-B03). Falling back to
        // the first membership is what happens on a fresh install anyway.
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
        void queryClient.refetchQueries({ queryKey: ['memberships'] });
    }, [queryClient]);

    // Re-read the memberships whenever a school-scoped request says no. The
    // memberships query itself is skipped so a failure there cannot feed
    // itself, and an already-running refetch is not queued behind another.
    const isFetchingMemberships = membershipsQuery.isFetching;
    useEffect(() => {
        return queryClient.getQueryCache().subscribe((event) => {
            if (event.query.queryKey[0] === 'memberships') return;
            if (!looksLikeLostAccess(event.query.state.error)) return;
            if (isFetchingMemberships) return;
            void queryClient.refetchQueries({ queryKey: ['memberships'] });
        });
    }, [queryClient, isFetchingMemberships]);

    // Being pushed out of a school is a change of context, not a sign-out: the
    // user stays logged in and keeps their other schools. What must not survive
    // is the old school's cached data sitting under a screen that now belongs
    // to a different one.
    //
    // QA-MOBILE-031: the revoke is frequently detected while the user is still
    // on a pushed school subscreen (`szkola/[section]`, `szkola/kadra`, ...),
    // so `router.replace('/praca')` only swapped the top of the outer Stack,
    // leaving the earlier `(tabs)` entry (still internally focused on the
    // "praca" tab) sitting underneath. A manual "Navigate up" from that point
    // popped back into that stale, orphaned entry, whose tab had since been
    // hidden from the bar (no active school left), and nothing rendered.
    // `router.dismissTo` issues React Navigation's POP_TO action instead: it
    // pops back to the existing `/praca` entry when there is one (discarding
    // whatever was pushed on top of it) and falls back to a normal navigation
    // when there is not, so no orphaned entry is ever left behind to return to.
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
        router.dismissTo('/praca');
    }, [activeSchool, memberships, queryClient]);

    // Keep the persisted value in step with the resolved school (covers both the
    // first pick and stale-membership recovery). Only writes when they diverge.
    //
    // The state is adjusted during render and only the write to storage stays
    // in an effect. Doing both in the effect committed one render where the
    // provider still named the old school, and everything reading this context
    // fetched for it before the correction landed.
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
