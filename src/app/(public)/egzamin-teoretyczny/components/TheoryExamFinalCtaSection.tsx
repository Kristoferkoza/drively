import Link from 'next/link';

import { GraduationCap } from 'lucide-react';

import { Button } from '@/components/ui/button';

export const TheoryExamFinalCtaSection = () => (
    <section
        aria-labelledby="final-cta-heading"
        className="bg-sky rounded-3xl border px-5 py-8 sm:px-8 lg:px-10"
    >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl space-y-3">
                <GraduationCap
                    className="text-info-text size-8"
                    aria-hidden="true"
                />
                <h2
                    id="final-cta-heading"
                    className="font-archivo text-2xl font-bold tracking-tight text-balance"
                >
                    Chcesz przejść dalej niż jedno próbne podejście?
                </h2>
                <p className="text-muted-foreground text-pretty">
                    Załóż konto, aby kontynuować naukę, wrócić do teorii i
                    przejść do planu, który odblokowuje pełne funkcje
                    przygotowania do egzaminu.
                </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:shrink-0">
                <Button asChild>
                    <Link href="/rejestracja?next=%2Fplatnosci%2Fcennik%23teoria">
                        Załóż konto i kontynuuj
                    </Link>
                </Button>
                <Button variant="outline" asChild>
                    <Link href="/szkoly-jazdy">Znajdź szkołę jazdy</Link>
                </Button>
            </div>
        </div>
    </section>
);
