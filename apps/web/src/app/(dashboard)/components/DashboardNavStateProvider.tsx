'use client';

import {
    createContext,
    useContext,
    useMemo,
    useState,
    type Dispatch,
    type ReactNode,
    type SetStateAction,
} from 'react';

import type { DashboardNavState } from '../lib/schemas';

interface DashboardNavStateContextValue {
    navState: DashboardNavState;
    setNavState: Dispatch<SetStateAction<DashboardNavState>>;
}

const DashboardNavStateContext =
    createContext<DashboardNavStateContextValue | null>(null);

// The server sends a fresh object every render, so identity says nothing about
// whether the state actually changed. The serialised form does.
const getDashboardNavStateKey = (navState: DashboardNavState) =>
    JSON.stringify(navState);

// Re-seeds on a different server value by adjusting state during render, not a
// `key` on an inner provider: rebuilding the scrolling container gave a fresh
// DOM node, and a fresh node starts at `scrollTop: 0`.
export const DashboardNavStateProvider = ({
    initialNavState,
    children,
}: {
    initialNavState: DashboardNavState;
    children: ReactNode;
}) => {
    const [navState, setNavState] = useState(initialNavState);
    const [seededKey, setSeededKey] = useState(() =>
        getDashboardNavStateKey(initialNavState),
    );

    const incomingKey = getDashboardNavStateKey(initialNavState);

    if (incomingKey !== seededKey) {
        setSeededKey(incomingKey);
        setNavState(initialNavState);
    }

    const value = useMemo(
        () => ({
            navState,
            setNavState,
        }),
        [navState],
    );

    return (
        <DashboardNavStateContext.Provider value={value}>
            {children}
        </DashboardNavStateContext.Provider>
    );
};

export const useDashboardNavState = () => {
    const context = useContext(DashboardNavStateContext);

    if (!context) {
        throw new Error(
            'useDashboardNavState must be used within DashboardNavStateProvider',
        );
    }

    return context;
};
