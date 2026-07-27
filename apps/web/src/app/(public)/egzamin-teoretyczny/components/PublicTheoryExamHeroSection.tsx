import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { SectionEyebrow } from '@/components/brand';
import { Button } from '@/components/ui/button';

import { publicRoutes } from '@/lib/routes';

import { ExamPreviewCard } from './ExamPreviewCard';

export const PublicTheoryExamHeroSection = () => (
    <section className="bg-sky relative left-1/2 -mt-8 w-screen -translate-x-1/2 px-4 py-12 sm:px-10 sm:py-16 lg:px-16">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-center lg:gap-16">
            <div className="max-w-3xl space-y-7">
                <SectionEyebrow>Egzamin teoretyczny online</SectionEyebrow>

                <div className="space-y-5">
                    <h1 className="font-heading text-foreground text-4xl font-bold tracking-tight text-balance md:text-5xl">
                        Sprawdź, jak wygląda egzamin teoretyczny na prawo jazdy
                    </h1>
                    <p className="text-muted-foreground max-w-2xl text-lg text-pretty">
                        Zobacz format pytań, punktację i przebieg testu zanim
                        przejdziesz do pełnej nauki. Jedno próbne podejście
                        pomaga szybko ocenić, czy jesteś gotowy na egzamin, czy
                        warto jeszcze poćwiczyć teorię.
                    </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                    <Button asChild>
                        <Link href={publicRoutes.theoryExamStart.format()}>
                            Rozpocznij darmowy egzamin
                            <ArrowRight
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                        </Link>
                    </Button>
                    <Button variant="outline" asChild>
                        <a href="#jak-dziala-egzamin">Zobacz, jak działa</a>
                    </Button>
                </div>

                <p className="text-muted-foreground text-sm text-pretty">
                    Pierwsze podejście jest dostępne bez logowania. Pełna nauka
                    teorii, historia wyników i kolejne tryby prowadzą do konta
                    oraz subskrypcji.
                </p>
            </div>

            <ExamPreviewCard />
        </div>
    </section>
);
