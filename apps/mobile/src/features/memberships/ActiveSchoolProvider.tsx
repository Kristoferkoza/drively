import {
    createContext,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from 'react';

import { useQuery } from '@tanstack/react-query';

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

type ActiveSchoolValue = {
    status: ActiveSchoolStatus;
    memberships: SchoolMembership[];
    activeSchool: SchoolMembership | null;
    setActiveSchool: (uuid: string) => void;
    refetch: () => void;
};

const ActiveSchoolContext = createContext<ActiveSchoolValue | null>(null);

export function ActiveSchoolProvider({ children }: { children: ReactNode }) {
    const membershipsQuery = useQuery({
        queryKey: ['memberships'],
        queryFn: fetchMyMemberships,
    });
    useAuthErrorSignOut(membershipsQuery.error);

    // The persisted selection loads async on mount; until it does we hold
    // `selectedUuid` as undefined and fall back to the first membership.
    const [selectedUuid, setSelectedUuid] = useState<string | null>(null);
    const [storageLoaded, setStorageLoaded] = useState(false);
    useEffect(() => {
        getActiveSchoolUuid().then((uuid) => {
            setSelectedUuid(uuid);
            setStorageLoaded(true);
        });
    }, []);

    const memberships = membershipsQuery.data ?? [];

    // Resolve the active school: the persisted pick if it is still an active
    // membership, otherwise the first one (recovers from a removed/renamed
    // school). null when the user has no memberships.
    const activeSchool =
        memberships.find((m) => m.uuid === selectedUuid) ??
        memberships[0] ??
        null;

    // Keep the persisted value in step with the resolved school (covers both the
    // first pick and stale-membership recovery). Only writes when they diverge.
    useEffect(() => {
        if (
            storageLoaded &&
            activeSchool &&
            activeSchool.uuid !== selectedUuid
        ) {
            setSelectedUuid(activeSchool.uuid);
            void setActiveSchoolUuid(activeSchool.uuid);
        }
    }, [storageLoaded, activeSchool, selectedUuid]);

    const setActiveSchool = (uuid: string) => {
        setSelectedUuid(uuid);
        void setActiveSchoolUuid(uuid);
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
                refetch: () => void membershipsQuery.refetch(),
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
