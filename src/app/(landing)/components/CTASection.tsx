import Link from 'next/link';

import { ArrowRight, CheckCircle2 } from 'lucide-react';

import { Button } from '@/components/ui/button';

const benefits = [
    'Darmowa rejestracja',
    'Wszystkie pytania egzaminacyjne',
    'Realistyczne symulacje',
    'Śledzenie postępów',
];

export const CTASection = () => {
    return (
        <section className="bg-primary px-10 py-20 lg:px-16">
            <div className="mx-auto max-w-3xl text-center">
                <h2 className="text-primary-foreground mb-6 text-3xl font-bold md:text-4xl">
                    Gotowy, żeby zdać za pierwszym razem?
                </h2>
                <p className="text-primary-foreground/80 mb-8 text-lg">
                    Dołącz do 50 000+ kursantów, którzy zaufali Drively. Zacznij
                    naukę już dziś - to nic nie kosztuje!
                </p>

                <div className="mb-10 flex flex-wrap justify-center gap-4">
                    {benefits.map((benefit) => (
                        <div
                            key={benefit}
                            className="bg-primary-foreground/10 flex items-center gap-2 rounded-full px-4 py-2"
                        >
                            <CheckCircle2
                                className="text-primary-foreground size-4"
                                aria-hidden="true"
                            />
                            <span className="text-primary-foreground text-sm">
                                {benefit}
                            </span>
                        </div>
                    ))}
                </div>

                <Button
                    variant="secondary"
                    asChild
                    className="bg-card text-primary hover:bg-card/90 text-base"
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
};
