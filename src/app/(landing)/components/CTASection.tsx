import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';

export const CTASection = () => (
    <section className="bg-blue-600 px-10 py-24 lg:px-16">
        <div className="mx-auto max-w-2xl text-center">
            <h2 className="mb-5 text-[2rem] leading-[1.1] font-bold text-white md:text-[2.5rem]">
                Zacznij swoją drogę
                <br />
                do prawa jazdy
            </h2>
            <p className="mb-10 text-lg text-white/80">
                Bezpłatny dostęp do teorii i symulacji egzaminu. Dla kursantów i
                szkół jazdy w Polsce.
            </p>
            <Button
                asChild
                className="bg-white text-blue-600 hover:bg-white/90"
            >
                <Link href="/rejestracja">
                    Zarejestruj się za darmo
                    <ArrowRight
                        className="size-4 shrink-0"
                        aria-hidden="true"
                    />
                </Link>
            </Button>
            <p className="mt-5 text-sm text-white/50">
                Bez karty kredytowej. Bez zobowiązań.
            </p>
        </div>
    </section>
);
