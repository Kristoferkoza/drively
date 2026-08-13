import { Check } from 'lucide-react';

import { DrivelyLogo } from '@/components/LogoLink';

const benefits = [
    'Wszystkie pytania egzaminacyjne WORD',
    'Realne symulacje i śledzenie postępu',
    'Harmonogram jazd i powiadomienia',
];

export const AuthVisualGradient = () => (
    <div className="bg-ink relative hidden overflow-hidden lg:flex">
        {/* Flat road motif: converging edges and a dashed centerline on the dark
            sign surface. No glow and no gradient (DESIGN.md §5): the L-plate is a
            flat blue sign, not a lamp. */}
        <svg
            className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
            viewBox="0 0 400 600"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
        >
            <line
                x1="80"
                y1="600"
                x2="180"
                y2="200"
                stroke="white"
                strokeWidth="1.5"
            />
            <line
                x1="320"
                y1="600"
                x2="220"
                y2="200"
                stroke="white"
                strokeWidth="1.5"
            />
            <line
                x1="200"
                y1="600"
                x2="200"
                y2="200"
                stroke="white"
                strokeWidth="1.5"
                strokeDasharray="24 16"
            />
        </svg>

        {/* Centered brand message */}
        <div className="relative z-10 flex w-full flex-col items-center justify-center gap-8 px-12 py-16 text-center">
            <DrivelyLogo size={60} />

            <div className="space-y-3">
                <h2 className="font-heading text-3xl font-bold text-balance text-white">
                    Twoja droga do prawa jazdy
                </h2>
                <p className="text-base text-pretty text-blue-100/70">
                    Teoria, kursy i postęp w jednym miejscu. Zacznij dziś -
                    egzamin będzie formalnością.
                </p>
            </div>

            <ul className="space-y-3 text-left">
                {benefits.map((benefit) => (
                    <li
                        key={benefit}
                        className="flex items-center gap-3 text-sm text-white/70"
                    >
                        <span
                            className="flex size-5 shrink-0 items-center justify-center rounded-md bg-blue-600/20"
                            aria-hidden="true"
                        >
                            <Check
                                className="size-3 text-blue-100"
                                strokeWidth={3}
                            />
                        </span>
                        {benefit}
                    </li>
                ))}
            </ul>
        </div>
    </div>
);
