import Link from 'next/link';

import { ArrowRight, CheckCircle2 } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Button } from '@/components/ui/button';

const benefits = [
    'Bezpłatna rejestracja',
    'Pełna baza pytań kat. B',
    'Symulacje egzaminu WORD',
    'Harmonogram jazd',
];

export const CTASection = () => (
    <section className="bg-blue-600 px-10 py-20 lg:px-16">
        <div className="mx-auto max-w-3xl text-center">
            <h2 className="mb-4 text-2xl font-bold text-white md:text-3xl">
                Zacznij swoją drogę do prawa jazdy
            </h2>
            <p className="mb-8 text-lg text-white/90">
                Teoria, symulacje egzaminu i harmonogram jazd — wszystko w
                jednym miejscu. Bezpłatnie.
            </p>

            <div className="mb-10 flex flex-wrap justify-center gap-3">
                {benefits.map((benefit) => (
                    <IconText
                        key={benefit}
                        icon={CheckCircle2}
                        className="rounded-full bg-white/10 px-4 py-2 text-sm text-white"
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
