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

const getDashboardNavStateKey = (navState: DashboardNavState) =>
    JSON.stringify(navState);

export const DashboardNavStateProvider = ({
    initialNavState,
    children,
}: {
    initialNavState: DashboardNavState;
    children: ReactNode;
}) => (
    <DashboardNavStateProviderInner
        key={getDashboardNavStateKey(initialNavState)}
        initialNavState={initialNavState}
    >
        {children}
    </DashboardNavStateProviderInner>
);

const DashboardNavStateProviderInner = ({
    initialNavState,
    children,
}: {
    initialNavState: DashboardNavState;
    children: ReactNode;
}) => {
    const [navState, setNavState] = useState(initialNavState);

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
