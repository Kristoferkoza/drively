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

// Holds the nav state the layout was rendered with, and re-seeds itself when
// the server sends a different one. That re-seeding used to be a `key` on an
// inner provider, so React rebuilt the sidebar, the bottom nav and the
// scrolling container, and a fresh DOM node starts at `scrollTop: 0`. Adjusting
// the state during render re-renders this component and nothing else.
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
