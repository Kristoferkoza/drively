import Image from 'next/image';
import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';

const trustSignals = [
    '3 200+ oficjalnych pytań kat. B',
    'Symulacje egzaminu WORD',
    'Dla kursantów i szkół jazdy',
];

export const HeroSection = () => (
    <section className="relative flex min-h-[92vh] items-center pt-16">
        <div className="absolute inset-0 z-0">
            <Image
                src="/hero_image.jpg"
                alt=""
                aria-hidden="true"
                fill
                priority
                sizes="100vw"
                className="object-cover object-center"
            />
            {/* Cinematic overlay — full dark on left, fades right */}
            <div className="absolute inset-0 bg-linear-to-r from-gray-950 via-gray-950/80 to-gray-950/30" />
            {/* Subtle brand tint */}
            <div className="absolute inset-0 bg-blue-600/8" />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-3xl px-10 lg:px-16">
            <h1 className="mb-6 text-2xl leading-tight font-bold text-white md:text-3xl">
                Zdaj prawo jazdy
                <br />
                <span className="text-blue-600">za pierwszym razem</span>
            </h1>

            <p className="mb-8 max-w-lg text-lg text-white/80 md:text-xl">
                Pełna baza pytań WORD, realistyczne symulacje egzaminu i
                harmonogram jazd — wszystko w jednym miejscu. Bezpłatny dostęp.
            </p>

            <div className="flex flex-col gap-4 sm:flex-row">
                <Button asChild>
                    <Link href="/rejestracja">
                        Zacznij za darmo
                        <ArrowRight
                            className="size-5 shrink-0"
                            aria-hidden="true"
                        />
                    </Link>
                </Button>

                <Button
                    variant="outline"
                    asChild
                    className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                >
                    <Link href="#jak-to-dziala">Jak to działa</Link>
                </Button>
            </div>

            <ul
                className="mt-10 flex flex-wrap gap-x-6 gap-y-2"
                aria-label="Kluczowe fakty"
            >
                {trustSignals.map((signal) => (
                    <li
                        key={signal}
                        className="flex items-center gap-1.5 text-sm text-white/60"
                    >
                        <span
                            className="size-1.5 shrink-0 rounded-full bg-blue-600"
                            aria-hidden="true"
                        />
                        {signal}
                    </li>
                ))}
            </ul>
        </div>
    </section>
);
