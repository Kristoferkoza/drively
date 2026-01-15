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

interface Stat {
    header: string;
    text: string;
}

const stats: Stat[] = [
    { header: '500+', text: 'szkół jazdy' },
    { header: '10k+', text: 'kursantów' },
    { header: '95%', text: 'zdawalność' },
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
                <RoadIcon />
                <CarIcon />
                <TrafficSignsIcon />
                <LandscapeIcon />
            </svg>
        </div>

        {/* Content overlay */}
        <div className="relative z-10 flex max-w-lg flex-col justify-center p-12 xl:p-16">
            <h2 className="text-foreground mb-6 text-3xl font-bold xl:text-4xl">
                Nowoczesna platforma dla szkół jazdy
            </h2>

            <ul className="space-y-4">
                {benefits.map((benefit, index) => (
                    <li
                        key={index}
                        className="text-muted-foreground flex items-center gap-2"
                    >
                        <CheckCircle2 className="text-primary size-5 shrink-0" />
                        <span className="text-base xl:text-lg">{benefit}</span>
                    </li>
                ))}
            </ul>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-6 pt-8">
                {stats.map((stat, index) => (
                    <div key={index}>
                        <p className="text-primary text-2xl font-bold xl:text-3xl">
                            {stat.header}
                        </p>
                        <p className="text-muted-foreground text-sm">
                            {stat.text}
                        </p>
                    </div>
                ))}
            </div>
        </div>
    </div>
);
