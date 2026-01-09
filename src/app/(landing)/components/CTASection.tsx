import Link from 'next/link';

import { ArrowRight, CheckCircle2 } from 'lucide-react';

import { Button } from '@/components/ui/button';

const benefits = [
    'Darmowa rejestracja',
    'Wszystkie pytania egzaminacyjne',
    'Realistyczne symulacje',
    'Śledzenie postępów',
];

export const CTASection = () => (
    <section className="bg-blue-600 px-10 py-20 lg:px-16">
        <div className="mx-auto max-w-3xl text-center">
            <h2 className="mb-6 text-3xl font-bold text-white md:text-4xl">
                Gotowy, żeby zdać za pierwszym razem?
            </h2>
            <p className="mb-8 text-lg text-white/80">
                Dołącz do 50 000+ kursantów, którzy zaufali Drively. Zacznij
                naukę już dziś - to nic nie kosztuje!
            </p>

            <div className="mb-10 flex flex-wrap justify-center gap-4">
                {benefits.map((benefit) => (
                    <div
                        key={benefit}
                        className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-2"
                    >
                        <CheckCircle2
                            className="size-4 text-white"
                            aria-hidden="true"
                        />
                        <span className="text-sm text-white">{benefit}</span>
                    </div>
                ))}
            </div>

            <Button
                asChild
                className="bg-white hover:bg-white/90 text-blue-600"
            >
                <Link href="/rejestracja">
                    Zarejestruj się za darmo
                    <ArrowRight
                        className="size-5 shrink-0"
                        aria-hidden="true"
                    />
                </Link>
            </Button>
        </div>
    </section>
);
