'use client';

import { useRef } from 'react';

import { OtherCar, TrainingCar } from '@/components/road';

import { useSceneProgress } from '@/hooks/use-scene-progress';

import { PARKED_CARS, PARKING_SPOT, getParkingPose } from '../lib/parking';

const toTransform = ({ x, y, angle }: ReturnType<typeof getParkingPose>) =>
    `translate(${x} ${y}) rotate(${angle})`;

/** The lesson ends where it should: the car backs into the gap as the page runs out. */
export const ParkingStrip = () => {
    const stripRef = useRef<HTMLDivElement>(null);
    const carRef = useRef<SVGGElement>(null);

    useSceneProgress(stripRef, 'enter', (progress) => {
        const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
        carRef.current?.setAttribute(
            'transform',
            toTransform(still ? PARKING_SPOT : getParkingPose(progress)),
        );
    });

    return (
        <div ref={stripRef} aria-hidden="true">
            <svg
                viewBox="0 0 1520 256"
                preserveAspectRatio="xMidYMid slice"
                className="block h-44 w-full sm:h-56 lg:h-64"
            >
                <rect width="1520" height="256" className="fill-pavement" />
                <rect y="10" width="1520" height="230" className="fill-road" />
                <path
                    d="M0 10H1520 M0 240H1520"
                    className="stroke-kerb"
                    strokeWidth="6"
                />
                <path
                    d="M0 92H1520"
                    className="stroke-road-line"
                    strokeWidth="5"
                    strokeDasharray="56 40"
                />
                {PARKED_CARS.map((x) => (
                    <g key={x} transform={`translate(${x} ${PARKING_SPOT.y})`}>
                        <OtherCar />
                    </g>
                ))}
                <g ref={carRef} transform={toTransform(PARKING_SPOT)}>
                    <TrainingCar />
                </g>
            </svg>
        </div>
    );
};
