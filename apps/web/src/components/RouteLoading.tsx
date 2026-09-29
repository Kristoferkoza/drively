'use client';

import { useEffect, useState } from 'react';

import styles from './RouteLoading.module.css';

interface RouteLoadingProps {
    label?: string;
}

// Positioned by an outer <g translate> so the inner group is free to animate
// `transform: rotate`. The tire stays inside the rotating group so its centered
// bounding box (not the off-center spokes) anchors `transform-box: fill-box`.
const Wheel = ({ cx, cy }: { cx: number; cy: number }) => (
    <g transform={`translate(${cx} ${cy})`}>
        <g className={styles.wheel}>
            <circle r="8" fill="var(--foreground)" />
            <circle r="3.2" fill="var(--background)" />
            <path
                d="M0 -3.2L0 -6.8M-2.8 1.6L-5.9 3.4M2.8 1.6L5.9 3.4"
                stroke="var(--background)"
                strokeWidth="1.2"
                strokeLinecap="round"
                opacity="0.85"
            />
        </g>
    </g>
);

const LoadingCar = () => (
    <svg
        viewBox="0 0 96 52"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="h-14 w-24 sm:h-16 sm:w-28 lg:h-20 lg:w-36"
    >
        <path
            d="M18 28.5C20.4 20.1 26.9 14 35.8 14H56.5C64.2 14 70.7 19.2 72.6 26.6L77.7 28.5C82.6 30.3 85.8 35 85.8 40.2V42H10.2V39.4C10.2 34.3 13.4 29.8 18 28.5Z"
            fill="currentColor"
        />
        <path
            d="M30.3 19.8C32.2 17.9 34.8 16.8 37.5 16.8H44.3V28.4H24.5L26.8 24.1C27.7 22.5 28.9 21 30.3 19.8Z"
            fill="white"
            opacity="0.92"
        />
        <path
            d="M49 16.8H56.2C61.3 16.8 65.7 20.4 66.7 25.4L67.3 28.4H49V16.8Z"
            fill="white"
            opacity="0.92"
        />
        <Wheel cx={28} cy={42} />
        <Wheel cx={68} cy={42} />
        <path
            d="M17 31.5H21.5"
            stroke="white"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.7"
        />
    </svg>
);

const Tree = () => (
    <svg viewBox="0 0 16 28" fill="none" aria-hidden="true" className="h-full">
        <path d="M7 18h2v10H7z" fill="currentColor" opacity="0.7" />
        <path d="M8 0 15 19H1L8 0Z" fill="currentColor" opacity="0.55" />
    </svg>
);

const RoadSign = () => (
    <svg viewBox="0 0 16 28" fill="none" aria-hidden="true" className="h-full">
        <path d="M7.2 9h1.6v19H7.2z" fill="currentColor" opacity="0.7" />
        <circle cx="8" cy="6" r="6" fill="currentColor" opacity="0.55" />
    </svg>
);

const Lamp = () => (
    <svg viewBox="0 0 16 28" fill="none" aria-hidden="true" className="h-full">
        <path d="M6 5h1.6v23H6z" fill="currentColor" opacity="0.65" />
        <path
            d="M6.8 5C6.8 2.8 8.6 1 10.8 1h3"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.65"
        />
    </svg>
);

// `transform` only, so the scene stays on the compositor. Enter and exit offsets
// are CSS variables because the box is 288px to 448px wide by breakpoint, and a
// literal distance would clip an object or waste the cycle off-screen.
const SceneryLane = ({
    lane,
    bottom,
    size,
    children,
}: {
    lane: string | undefined;
    bottom: string;
    size: string;
    children: React.ReactNode;
}) => (
    <div
        className={`${styles.scenery} ${lane} text-muted-foreground absolute ${bottom} ${size}`}
        style={
            {
                // Frame plus one object width at each end: nothing is seen appearing,
                // and crossing time follows the frame instead of a fixed distance.
                '--scenery-enter': 'calc(100% + 3rem)',
                '--scenery-exit': '-3rem',
            } as React.CSSProperties
        }
        aria-hidden="true"
    >
        {children}
    </div>
);

// A streaming server component reports no progress, so any percentage would be
// invented; elapsed time is the only thing this fallback can honestly measure.
const WAIT_STAGES = [
    { after: 3500, label: 'Pobieramy dane, jeszcze chwila…' },
    { after: 9000, label: 'Łącze jest dziś wolniejsze. Nadal pracujemy…' },
];

const useWaitLabel = (initialLabel: string) => {
    const [label, setLabel] = useState(initialLabel);

    useEffect(() => {
        const timers = WAIT_STAGES.map((stage) =>
            window.setTimeout(() => setLabel(stage.label), stage.after),
        );

        return () => timers.forEach((timer) => window.clearTimeout(timer));
    }, [initialLabel]);

    return label;
};

/** Shared `loading.tsx` fallback: keeps the layout visible while a server component streams. */
export const RouteLoading = ({
    label = 'Wyznaczamy trasę…',
}: RouteLoadingProps) => {
    const waitLabel = useWaitLabel(label);

    return (
        <div className="flex min-h-[50vh] w-full items-center justify-center px-6 py-10">
            <div
                role="status"
                aria-live="polite"
                aria-label={waitLabel}
                className="flex flex-col items-center gap-5 text-center"
            >
                <div className="bg-sky ring-border/70 relative flex h-36 w-72 items-end justify-center overflow-hidden rounded-md p-6 ring-1 sm:h-40 sm:w-80 lg:h-48 lg:w-md lg:p-8">
                    <div className="bg-primary/15 absolute top-6 left-8 h-3 w-14 rounded-full blur-sm sm:w-16 lg:top-8 lg:left-12 lg:h-4 lg:w-20" />
                    <div className="bg-primary/10 absolute top-12 right-7 h-2.5 w-16 rounded-full blur-sm sm:w-20 lg:top-16 lg:right-10 lg:h-3 lg:w-24" />

                    {/* Far lane sits higher and runs slower, which is what
                        distance looks like; the near lane travels at the speed
                        of the road so the car and the world agree. */}
                    <SceneryLane
                        lane={styles.sceneryD}
                        bottom="bottom-[4.5rem] sm:bottom-20 lg:bottom-24"
                        size="h-4 lg:h-5"
                    >
                        <Tree />
                    </SceneryLane>
                    <SceneryLane
                        lane={styles.sceneryB}
                        bottom="bottom-[4.5rem] sm:bottom-20 lg:bottom-24"
                        size="h-3.5 lg:h-4"
                    >
                        <Lamp />
                    </SceneryLane>
                    <SceneryLane
                        lane={styles.sceneryA}
                        bottom="bottom-11 sm:bottom-12 lg:bottom-14"
                        size="h-6 lg:h-7"
                    >
                        <RoadSign />
                    </SceneryLane>
                    <SceneryLane
                        lane={styles.sceneryC}
                        bottom="bottom-11 sm:bottom-12 lg:bottom-14"
                        size="h-7 lg:h-8"
                    >
                        <Tree />
                    </SceneryLane>

                    <div
                        className={`${styles.car} text-primary-text absolute bottom-12 z-10 sm:bottom-14 lg:bottom-16`}
                    >
                        <LoadingCar />
                    </div>

                    <div className="relative h-9 w-full overflow-hidden rounded-full bg-gray-800 sm:h-10 lg:h-12 dark:bg-gray-950">
                        <div
                            className={`${styles.roadLines} absolute top-1/2 left-0 h-1.5 w-[200%] -translate-y-1/2 lg:h-2`}
                        />
                    </div>
                </div>

                <span className="text-muted-foreground text-sm sm:text-base">
                    {waitLabel}
                </span>
            </div>
        </div>
    );
};
