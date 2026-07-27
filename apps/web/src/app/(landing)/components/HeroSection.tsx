import Link from 'next/link';

import { ArrowRight, Check } from 'lucide-react';

import { SectionEyebrow } from '@/components/brand';
import { Button } from '@/components/ui/button';

import { HeroExamCard } from './HeroExamCard';

const trustPoints = [
    'Pełna baza pytań WORD',
    'Wybór szkoły i kursu',
    'Harmonogram jazd i postęp',
];

export const HeroSection = () => (
    <section className="bg-sky">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-6 py-14 sm:py-20 lg:grid-cols-[1fr_400px] lg:items-center lg:gap-16 lg:px-16 lg:py-24">
            <div className="max-w-xl">
                <div className="animate-landing-in mb-6">
                    <SectionEyebrow>
                        Platforma do nauki na prawo jazdy
                    </SectionEyebrow>
                </div>

                <h1 className="font-heading animate-landing-in-d1 text-foreground mb-6 text-4xl font-bold tracking-tight text-balance md:text-5xl">
                    Zdobądź prawo jazdy -{' '}
                    <span className="text-info-text">
                        wszystko w jednym miejscu.
                    </span>
                </h1>

                <p className="animate-landing-in-d2 text-muted-foreground mb-8 max-w-lg text-lg text-pretty">
                    Teoria z oficjalną bazą pytań WORD, wybór szkoły i kursu,
                    harmonogram jazd i postęp nauki - od pierwszego pytania po
                    odbiór prawa jazdy.
                </p>

                <div className="animate-landing-in-d2 flex flex-col gap-3 sm:flex-row">
                    <Button asChild>
                        <Link href="/rejestracja">
                            Załóż darmowe konto
                            <ArrowRight
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                        </Link>
                    </Button>

                    <Button variant="outline" asChild>
                        <Link href="/egzamin-teoretyczny">
                            Sprawdź egzamin teoretyczny
                        </Link>
                    </Button>
                </div>

                <ul className="animate-landing-in-d3 mt-10 flex flex-wrap gap-x-6 gap-y-3 border-t border-blue-600/10 pt-7">
                    {trustPoints.map((point) => (
                        <li
                            key={point}
                            className="text-muted-foreground flex items-center gap-2 text-sm"
                        >
                            <span
                                className="flex size-5 shrink-0 items-center justify-center rounded-full bg-blue-600/10"
                                aria-hidden="true"
                            >
                                <Check
                                    className="text-info-text size-3"
                                    strokeWidth={3}
                                />
                            </span>
                            {point}
                        </li>
                    ))}
                </ul>
            </div>

            <div className="justify-self-center lg:justify-self-end">
                <HeroExamCard />
            </div>
        </div>
    </section>
);
