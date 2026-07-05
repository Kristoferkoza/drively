'use client';

import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { DrivingoLogo } from '@/components/LogoLink';

export const AuthVisualGradient = () => {
    const t = useTranslations('auth.visual');

    const benefits = [
        t('benefits.examQuestions'),
        t('benefits.simulations'),
        t('benefits.schedule'),
    ];

    return (
        <div className="bg-ink relative hidden overflow-hidden lg:flex">
            {/* Road at dusk - dark base with blue headlight glow */}
            <div
                className="pointer-events-none absolute inset-0"
                aria-hidden="true"
            >
                {/* Ambient glow - headlights on wet asphalt */}
                <div className="absolute bottom-[-10%] left-1/2 size-125 -translate-x-1/2 rounded-full bg-blue-600/20 blur-3xl" />
                {/* Upper atmosphere */}
                <div className="absolute inset-x-0 top-0 h-1/2 bg-linear-to-b from-blue-600/10 to-transparent" />
                {/* Road perspective - converging edges + dashed centerline */}
                <svg
                    className="absolute inset-0 h-full w-full opacity-20"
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
                {/* Vanishing-point glow */}
                <div className="absolute top-[28%] left-1/2 size-48 -translate-x-1/2 rounded-full bg-blue-600/15 blur-2xl" />
            </div>

            {/* Centered brand message */}
            <div className="relative z-10 flex w-full flex-col items-center justify-center gap-8 px-12 py-16 text-center">
                <DrivingoLogo size={60} />

                <div className="space-y-3">
                    <h2 className="font-archivo text-3xl font-bold text-balance text-white">
                        {t('heading')}
                    </h2>
                    <p className="text-base text-pretty text-blue-100/70">
                        {t('subtitle')}
                    </p>
                </div>

                <ul className="space-y-3 text-left">
                    {benefits.map((benefit) => (
                        <li
                            key={benefit}
                            className="flex items-center gap-3 text-sm text-white/70"
                        >
                            <span
                                className="flex size-5 shrink-0 items-center justify-center rounded-full bg-blue-600/20"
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
};
