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

/**
 * Holds the nav state the layout was rendered with, and re-seeds itself when
 * the server sends a different one.
 *
 * That re-seeding used to be a `key` on an inner provider, which meant React
 * threw away and rebuilt everything the layout wraps: the sidebar, the bottom
 * nav, and the scrolling container holding the page. A fresh DOM node starts at
 * `scrollTop: 0`, so toggling "Pokaż sekcję nauki" at the bottom of
 * `/profil/preferencje` jumped the reader back to the top and made a second
 * toggle a scroll away (reported 2026-08-31).
 *
 * Adjusting the state during render instead is React's own answer to "reset
 * state when a prop changes". It re-renders this component and nothing else,
 * so the page keeps its scroll position while the navigation still updates.
 */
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
