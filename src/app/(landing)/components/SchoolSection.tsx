import { BarChart3, Calendar, Users, type LucideIcon } from 'lucide-react';

import { SignTile } from '@/components/brand';
import { Button } from '@/components/ui/button';

import { BRAND_EMAIL } from '@/lib/brand';

import { SectionHeader } from './SectionHeader';

interface Benefit {
    icon: LucideIcon;
    title: string;
    description: string;
}

const benefits: Benefit[] = [
    {
        icon: Users,
        title: 'Zarządzanie kursantami',
        description:
            'Pełna lista kursantów, statusy kursów, dokumentacja — w jednym panelu bez papierowej roboty.',
    },
    {
        icon: Calendar,
        title: 'Harmonogram instruktorów',
        description:
            'Planuj jazdy, zarządzaj dostępnością instruktorów i synchronizuj kalendarze szkoły.',
    },
    {
        icon: BarChart3,
        title: 'Raporty i finanse',
        description:
            'Przejrzyste zestawienia finansowe, raportowanie postępów kursantów i statystyki szkoły.',
    },
];

export const SchoolSection = () => (
    <section id="dla-szkol" className="bg-ink px-10 py-24 lg:px-16">
        <div className="mx-auto max-w-6xl">
            <SectionHeader
                onInk
                eyebrow="Dla szkół jazdy"
                title="Zarządzaj szkołą, nie papierkową robotą"
                description="Kompletny panel administracyjny dopasowany do potrzeb polskich szkół nauki jazdy."
            />

            <div className="mt-14 grid gap-4 md:grid-cols-3">
                {benefits.map(({ icon, title, description }) => (
                    <div
                        key={title}
                        className="rounded-2xl border border-white/10 bg-white/5 p-6 transition-colors hover:border-white/20 hover:bg-white/[0.07]"
                    >
                        <SignTile
                            icon={icon}
                            variant="onInk"
                            size="md"
                            className="mb-4"
                        />
                        <h3 className="font-archivo mb-2 font-bold text-white">
                            {title}
                        </h3>
                        <p className="text-sm text-white/60">{description}</p>
                    </div>
                ))}
            </div>

            <div className="mt-12 text-center">
                <Button
                    asChild
                    variant="outline"
                    className="border-white/20 bg-white/5 text-white hover:border-white/30 hover:bg-white/10"
                >
                    <a href={`mailto:${BRAND_EMAIL}`}>Skontaktuj się z nami</a>
                </Button>
                <p className="mt-3 text-sm text-white/40">
                    Wdrożenie dostosowane do potrzeb Twojej szkoły
                </p>
            </div>
        </div>
    </section>
);
