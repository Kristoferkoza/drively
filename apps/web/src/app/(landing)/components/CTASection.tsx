import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';

export const CTASection = () => (
    <section className="bg-blue-600 px-10 py-28 lg:px-16">
        <div className="mx-auto max-w-2xl text-center">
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
