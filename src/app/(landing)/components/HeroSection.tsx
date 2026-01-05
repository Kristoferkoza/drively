import Image from 'next/image';
import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { SocialProofBadge } from './SocialProofBadge';

export const HeroSection = () => {
    return (
        <section className="relative flex min-h-[90vh] items-center pt-16">
            {/* Background image */}
            <div className="absolute inset-0 z-0">
                <Image
                    src="/hero_image.jpg"
                    alt=""
                    aria-hidden="true"
                    fill
                    priority
                    sizes="100vw"
                    className="object-cover"
                />
                <div className="absolute inset-0 bg-linear-to-r from-gray-950/90 via-gray-950/70 to-gray-950/40" />
            </div>

            <div className="relative z-10 mx-auto w-full max-w-6xl px-4 md:px-10 lg:px-16">
                <SocialProofBadge />

                <h1 className="animate-fade-up animation-delay-100 mb-6 text-2xl leading-tight font-bold text-white md:text-3xl">
                    Zdaj prawo jazdy
                    <br />
                    <span className="text-blue-600">za pierwszym razem</span>
                </h1>

                <p className="animate-fade-up animation-delay-200 mb-8 max-w-lg text-lg text-white/80 md:text-xl">
                    Darmowa aplikacja, która przeprowadzi Cię przez cały proces
                    nauki - od teorii po praktyczne jazdy. Dołącz do 50 000+
                    kursantów!
                </p>

                <div className="animate-fade-up animation-delay-300 flex flex-col gap-4 sm:flex-row">
                    <Button asChild>
                        <Link href="/rejestracja">
                            Zarejestruj się za darmo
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
                        <Link href="#jak-to-dziala">Zobacz, jak to działa</Link>
                    </Button>
                </div>
            </div>
        </section>
    );
};
