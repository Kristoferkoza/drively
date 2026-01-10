import Link from 'next/link';

import { ArrowRight, CheckCircle2 } from 'lucide-react';

import { IconText } from '@/components/IconText';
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
            <p className="mb-8 text-lg text-white/90">
                Dołącz do 50 000+ kursantów, którzy zaufali Drively. Zacznij
                naukę już dziś - to nic nie kosztuje!
            </p>

            <div className="mb-10 flex flex-wrap justify-center gap-4">
                {benefits.map((benefit) => (
                    <IconText
                        key={benefit}
                        icon={CheckCircle2}
                        className="rounded-full bg-white/10 px-4 py-2 text-white"
                        iconClassName="text-white"
                    >
                        {benefit}
                    </IconText>
                ))}
            </div>

            <Button
                asChild
                className="bg-white text-blue-600 hover:bg-white/90"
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
