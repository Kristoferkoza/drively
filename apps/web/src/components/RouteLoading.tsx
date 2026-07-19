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
        className="h-14 w-24 drop-shadow-sm sm:h-16 sm:w-28 lg:h-20 lg:w-36"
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

/**
 * Shared App Router `loading.tsx` fallback. Keeps the surrounding layout visible
 * and shows a themed route loader while a server component streams its data, so
 * navigations have visible feedback instead of a frozen page.
 */
export const RouteLoading = ({
    label = 'Wyznaczamy trasę…',
}: RouteLoadingProps) => (
    <div className="flex min-h-[50vh] w-full items-center justify-center px-6 py-10">
        <div
            role="status"
            aria-live="polite"
            aria-label={label}
            className="flex flex-col items-center gap-5 text-center"
        >
            <div className="bg-sky ring-border/70 relative flex h-36 w-72 items-end justify-center overflow-hidden rounded-3xl p-6 shadow-sm ring-1 sm:h-40 sm:w-80 lg:h-48 lg:w-md lg:p-8">
                <div className="bg-primary/15 absolute top-6 left-8 h-3 w-14 rounded-full blur-sm sm:w-16 lg:top-8 lg:left-12 lg:h-4 lg:w-20" />
                <div className="bg-primary/10 absolute top-12 right-7 h-2.5 w-16 rounded-full blur-sm sm:w-20 lg:top-16 lg:right-10 lg:h-3 lg:w-24" />

                <div
                    className={`${styles.car} text-primary-text absolute bottom-12 z-10 sm:bottom-14 lg:bottom-16`}
                >
                    <LoadingCar />
                </div>

                <div className="relative h-9 w-full overflow-hidden rounded-full bg-gray-800 shadow-inner sm:h-10 lg:h-12 dark:bg-gray-950">
                    <div
                        className={`${styles.roadLines} absolute top-1/2 left-0 h-1.5 w-[200%] -translate-y-1/2 lg:h-2`}
                    />
                </div>
            </div>

            <span className="text-muted-foreground text-sm sm:text-base">
                {label}
            </span>
        </div>
    </div>
);
