import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';

export const CTASection = () => (
    <section className="relative overflow-hidden bg-blue-600 px-10 py-28 lg:px-16">
        {/* Road atmosphere */}
        <div
            className="pointer-events-none absolute inset-0"
            aria-hidden="true"
        >
            <div className="absolute -top-24 left-1/2 size-120 -translate-x-1/2 rounded-full bg-white/10 blur-3xl" />
            <div className="absolute bottom-10 left-1/2 h-px w-full max-w-3xl -translate-x-1/2 border-t-2 border-dashed border-white/20" />
        </div>

        <div className="relative mx-auto max-w-2xl text-center">
            <h2 className="font-archivo mb-5 text-3xl font-bold tracking-tight text-balance text-white md:text-4xl">
                Zacznij swoją drogę do prawa jazdy
            </h2>
            <p className="mb-10 text-lg text-pretty text-white/80">
                Bezpłatny dostęp do teorii i symulacji egzaminu. Dla kursantów i
                szkół jazdy w Polsce.
            </p>
            <Button
                asChild
                className="bg-white text-blue-600 hover:bg-white/90 hover:text-blue-600"
            >
                <Link href="/rejestracja">
                    Załóż darmowe konto
                    <ArrowRight
                        className="size-4 shrink-0"
                        aria-hidden="true"
                    />
                </Link>
            </Button>
            <p className="mt-5 text-sm text-white/60">
                Bez karty kredytowej. Bez zobowiązań.
            </p>
        </div>
    </section>
);
