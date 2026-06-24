import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { HeroExamCard } from './HeroExamCard';

const heroStats = [
    { value: '3 200+', label: 'pytań kat. B' },
    { value: '32', label: 'pyt. na egzaminie' },
    { value: '0 zł', label: 'za teorię i symulacje' },
];

export const HeroSection = () => (
    <section className="overflow-hidden bg-[#E8F1FF] pt-16">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-6 py-16 lg:grid-cols-[1fr_380px] lg:items-center lg:gap-16 lg:px-16 lg:py-24">
            {/* Left: text */}
            <div className="max-w-xl">
                <div className="animate-landing-in mb-6 inline-flex items-center gap-2 rounded-full bg-blue-600/10 px-4 py-2">
                    <span
                        className="size-1.5 shrink-0 rounded-full bg-blue-600"
                        aria-hidden="true"
                    />
                    <span className="text-sm font-bold text-blue-600">
                        Platforma do nauki teorii jazdy
                    </span>
                </div>

                <h1 className="animate-landing-in-d1 mb-6 text-[2.25rem] leading-[1.06] font-bold tracking-tight text-gray-950 md:text-[2.75rem] lg:text-[3.25rem]">
                    Zdaj egzamin teorii
                    <br />
                    <span className="text-blue-600">za pierwszym razem.</span>
                </h1>

                <p className="animate-landing-in-d2 mb-8 text-lg text-gray-500 lg:text-xl">
                    Oficjalna baza pytań WORD, realistyczne symulacje egzaminu i
                    harmonogram jazd — wszystko bezpłatnie.
                </p>

                <div className="animate-landing-in-d2 flex flex-col gap-3 sm:flex-row">
                    <Button asChild>
                        <Link href="/rejestracja">
                            Zacznij za darmo
                            <ArrowRight
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                        </Link>
                    </Button>
                    <Button variant="outline" asChild>
                        <Link href="#jak-to-dziala">Jak to działa</Link>
                    </Button>
                </div>

                <div className="animate-landing-in-d3 mt-10 flex flex-wrap gap-x-8 gap-y-3 border-t border-blue-600/10 pt-8">
                    {heroStats.map(({ value, label }) => (
                        <div key={value}>
                            <span className="text-xl font-bold text-gray-950">
                                {value}
                            </span>
                            <span className="ml-1.5 text-sm text-gray-500">
                                {label}
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Right: product card */}
            <div className="flex justify-center lg:justify-end">
                <HeroExamCard />
            </div>
        </div>
    </section>
);
