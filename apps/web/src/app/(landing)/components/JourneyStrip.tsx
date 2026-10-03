import { Award, BookOpen, Building2, Car, type LucideIcon } from 'lucide-react';

import { SectionEyebrow, SignTile } from '@/components/brand';

import { isModuleEnabled } from '@/lib/feature-flags';

interface Stage {
    icon: LucideIcon;
    title: string;
    description: string;
}

const stages: Stage[] = [
    {
        icon: BookOpen,
        title: 'Teoria',
        description: 'Baza pytań WORD i symulacje egzaminu',
    },
    {
        icon: Building2,
        title: 'Szkoła i kurs',
        description: isModuleEnabled('marketplace')
            ? 'Znajdź szkołę i kurs dla siebie'
            : 'Twój kurs w szkole jazdy w jednym miejscu',
    },
    {
        icon: Car,
        title: 'Jazdy',
        description: 'Harmonogram lekcji i postęp kursu',
    },
    {
        icon: Award,
        title: 'Egzamin',
        description: 'Przygotuj się i zdaj za pierwszym razem',
    },
];

export const JourneyStrip = () => (
    <section className="bg-ink px-10 py-16 lg:px-16">
        <div className="mx-auto max-w-5xl">
            <div className="flex justify-center">
                <SectionEyebrow onInk>
                    Twoja droga do prawa jazdy
                </SectionEyebrow>
            </div>

            <div className="relative mt-12 grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
                {/* Dashed road connecting the stages */}
                <div
                    aria-hidden="true"
                    className="absolute top-6 right-[12.5%] left-[12.5%] hidden border-t-2 border-dashed border-white/15 md:block"
                />

                {stages.map(({ icon, title, description }) => (
                    <div
                        key={title}
                        className="relative flex flex-col items-center gap-3 text-center"
                    >
                        <SignTile icon={icon} variant="onInk" size="md" />
                        <div className="space-y-1">
                            <p className="font-heading font-bold text-white">
                                {title}
                            </p>
                            <p className="mx-auto max-w-45 text-sm text-white/55">
                                {description}
                            </p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    </section>
);
