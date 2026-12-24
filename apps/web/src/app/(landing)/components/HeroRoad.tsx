import { OtherCar, TrainingCar, Zebra } from '@/components/road';

import { cn } from '@/lib/cn';

import styles from './landing.module.css';

/** The car comes down the street, signals and pulls up to the kerb under the lesson card. */
export const HeroRoad = () => (
    <svg
        viewBox="0 0 1600 260"
        preserveAspectRatio="xMaxYMid slice"
        className={cn('h-44 w-full shrink-0 sm:h-56 lg:h-64', styles.heroRoad)}
        aria-hidden="true"
    >
        <rect width="1600" height="260" className="fill-pavement" />
        <rect y="30" width="1600" height="194" className="fill-road" />
        <path
            d="M0 30H1600 M0 224H1600"
            className="stroke-kerb"
            strokeWidth="6"
        />
        <path
            d="M0 124H700 M916 124H1600"
            className="stroke-road-line"
            strokeWidth="5"
            strokeDasharray="56 40"
        />
        <path
            d="M690 128V221 M926 33V120"
            className="stroke-road-line"
            strokeWidth="9"
        />
        <Zebra x={740} y={33} width={136} height={188} />

        <g className={styles.heroOncoming}>
            <OtherCar />
        </g>
        <g className={styles.heroCar}>
            <TrainingCar />
            <path
                d="M53 22h9v7h-9z M-62 22h9v7h-9z"
                className={cn('fill-yellow-500', styles.heroSignal)}
            />
        </g>
    </svg>
);
