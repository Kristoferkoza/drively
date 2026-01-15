import { CheckCircle2 } from 'lucide-react';

import { CarIcon } from '../icons/CarIcon';
import { LandscapeIcon } from '../icons/LandspaceIcon';
import { RoadIcon } from '../icons/RoadIcon';
import { TrafficSignsIcon } from '../icons/TrafficSignsIcon';

const benefits: string[] = [
    'Łatwiejsza komunikacja instruktor-uczeń',
    'Jedno konto, wiele szkół jazdy',
    'Pełna kontrola nad procesem nauki',
];

export const LoginVisual = () => (
    <div className="bg-primary/5 relative hidden flex-1 overflow-hidden lg:flex">
        <div className="from-primary/10 via-primary/5 to-secondary/10 absolute inset-0 bg-linear-to-br" />

        <div className="absolute inset-0 flex items-center justify-center p-12">
            <svg
                viewBox="0 0 400 400"
                className="w-full max-w-md opacity-90"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
            >
                {/* Road */}
                <RoadIcon />

                {/* Car body */}
                <CarIcon />

                {/* Traffic signs */}
                <TrafficSignsIcon />

                {/* Trees/landscape elements */}
                <LandscapeIcon />
            </svg>
        </div>

        {/* Content overlay */}
        <div className="relative z-10 flex flex-col justify-center p-12 xl:p-16">
            <div className="max-w-lg">
                <h2 className="text-foreground mb-6 text-3xl leading-tight font-bold xl:text-4xl">
                    Drively - nowoczesna platforma dla szkół jazdy
                </h2>

                <ul className="space-y-4">
                    {benefits.map((benefit, index) => (
                        <li
                            key={index}
                            className="text-muted-foreground flex items-start gap-3"
                        >
                            <CheckCircle2 className="text-primary size-5 shrink-0" />
                            <span className="text-base xl:text-lg">
                                {benefit}
                            </span>
                        </li>
                    ))}
                </ul>

                {/* Stats */}
                <div className="border-border/50 mt-10 grid grid-cols-3 gap-6 border-t pt-8">
                    <div>
                        <p className="text-primary text-2xl font-bold xl:text-3xl">
                            500+
                        </p>
                        <p className="text-muted-foreground text-sm">
                            szkół jazdy
                        </p>
                    </div>
                    <div>
                        <p className="text-primary text-2xl font-bold xl:text-3xl">
                            10k+
                        </p>
                        <p className="text-muted-foreground text-sm">
                            kursantów
                        </p>
                    </div>
                    <div>
                        <p className="text-primary text-2xl font-bold xl:text-3xl">
                            95%
                        </p>
                        <p className="text-muted-foreground text-sm">
                            zdawalność
                        </p>
                    </div>
                </div>
            </div>
        </div>
    </div>
);
