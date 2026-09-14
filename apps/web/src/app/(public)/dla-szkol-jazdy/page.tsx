import { LayoutDashboard, UserCheck, Workflow } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { FeatureCard, PageHero, SectionIntro } from '@/components/marketing';

import { BRAND_NAME } from '@/lib/brand';
import { publicRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';

import { SchoolLeadForm } from './components/SchoolLeadForm';

export const metadata = publicPageMetadata({
    title: `${BRAND_NAME} dla szkół jazdy, pozyskuj kursantów bez abonamentu`,
    description:
        'Bezpłatny system do prowadzenia szkoły jazdy i dostęp do kursantów szukających kursu. Bez opłaty abonamentowej. Zostaw kontakt i porozmawiajmy.',
    canonical: publicRoutes.forSchools.format(),
});

const PROMISES = [
    {
        icon: UserCheck,
        title: 'Kursanci, nie leady do odkupienia',
        description:
            'Kursant znajduje Waszą szkołę w wyszukiwarce, porównuje ofertę i kupuje kurs. Płacicie prowizję od ceny opłaconego kursu, nie za kliknięcia i nie z góry.',
    },
    {
        icon: LayoutDashboard,
        title: 'System szkoły za 0 zł',
        description:
            'Kalendarz jazd, kursanci, dokumentacja, płatności i rozliczenia instruktorów w jednym miejscu. Bez abonamentu, także jeśli kursanta pozyskaliście sami.',
    },
    {
        icon: Workflow,
        title: 'Koniec przepisywania danych',
        description:
            'Oferta, zapis, płatność, kalendarz i dokumenty to jeden obieg. Nie przenosicie tych samych danych między zeszytem, arkuszem i telefonem.',
    },
];

type PageProps = {
    searchParams: Promise<{ source?: string }>;
};

const SchoolLeadPage = async ({ searchParams }: PageProps) => {
    const { source } = await searchParams;

    return (
        <div className="space-y-12">
            <PageHero
                bleedTop
                eyebrow="Dla szkół jazdy"
                title="Pozyskuj kursantów bez abonamentu"
                lede={`${BRAND_NAME} łączy marketplace kursów prawa jazdy z bezpłatnym systemem do prowadzenia szkoły. Startujemy w Warszawie i Toruniu, szukamy szkół, które wejdą w to z nami od początku.`}
            />

            <section aria-labelledby="promises-heading" className="space-y-8">
                <SectionIntro
                    align="left"
                    titleId="promises-heading"
                    title={`Co daje ${BRAND_NAME} szkole`}
                />
                <div className="grid gap-6 sm:grid-cols-3">
                    {PROMISES.map((promise) => (
                        <FeatureCard
                            key={promise.title}
                            icon={promise.icon}
                            title={promise.title}
                            description={promise.description}
                        />
                    ))}
                </div>
            </section>

            <section className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
                <div className="space-y-4">
                    <Heading level={2} size="lg">
                        Porozmawiajmy
                    </Heading>
                    <p className="text-muted-foreground text-sm">
                        Zostawcie kontakt, a oddzwonimy w ciągu jednego dnia
                        roboczego. Nie zakładamy konta, nie prosimy o NIP ani o
                        cennik, chcemy najpierw posłuchać, jak działa Wasza
                        szkoła i czy {BRAND_NAME} ma Wam co zaoferować.
                    </p>
                    <p className="text-muted-foreground text-sm">
                        Jesteście spoza Warszawy i Torunia? Zostawcie kontakt
                        mimo to, kolejne miasta wybieramy właśnie na podstawie
                        takich zgłoszeń.
                    </p>
                </div>

                <div className="border-border bg-card rounded-md border p-6">
                    <SchoolLeadForm source={source ?? ''} />
                </div>
            </section>
        </div>
    );
};

export default SchoolLeadPage;
