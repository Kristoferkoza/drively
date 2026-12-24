import Link from 'next/link';

import { Heading } from '@/components/Heading';
import { DetailItem, DetailList } from '@/components/detail-list';
import { PageIntro } from '@/components/marketing';
import { Button } from '@/components/ui/button';

import { BRAND_NAME } from '@/lib/brand';
import { authRoutes, publicRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';

import { SchoolLeadForm } from './components/SchoolLeadForm';

export const metadata = publicPageMetadata({
    title: `${BRAND_NAME} dla szkół jazdy: dokumenty, grafik i raty w jednym miejscu`,
    description:
        'Co dzieje się z kartą jazdy, książką ewidencji, grafikiem i ratami, gdy szkoła jazdy prowadzi je w jednym systemie.',
    canonical: publicRoutes.forSchools.format(),
});

const PAPERWORK = [
    {
        paper: 'Karta przeprowadzonych zajęć',
        inSystem:
            'Wpis powstaje z jazdy w kalendarzu. Instruktor i kursant podpisują go na telefonach.',
    },
    {
        paper: 'Książka ewidencji osób szkolonych',
        inSystem:
            'Uzupełnia się przy zapisie na kurs i przy jego zamknięciu. Drukujesz ją z filtrem na rocznik.',
    },
    {
        paper: 'Grafik na ścianie',
        inSystem:
            'Kalendarz pilnuje, żeby auto i instruktor nie mieli dwóch jazd naraz.',
    },
    {
        paper: 'Zeszyt z wpłatami',
        inSystem:
            'Przy kursancie widać raty, zaległości i to, kto przyjął gotówkę.',
    },
    {
        paper: 'Teczka kursanta',
        inSystem:
            'Numer PKK, badania i zgody mają swój stan, więc brak widać przed pierwszą jazdą.',
    },
];

type PageProps = {
    searchParams: Promise<{ source?: string }>;
};

const SchoolLeadPage = async ({ searchParams }: PageProps) => {
    const { source } = await searchParams;

    return (
        <div className="space-y-16 lg:space-y-24">
            <PageIntro
                title="Co znika z biurka w szkole jazdy"
                actions={
                    <Button asChild>
                        <Link href={authRoutes.login.format()}>
                            Zaloguj się na konto pokazowe
                        </Link>
                    </Button>
                }
            >
                {BRAND_NAME} prowadzi dokumenty, grafik i rozliczenia ośrodka
                szkolenia kierowców. Każdą rzecz zapisuje się raz, tam gdzie
                powstaje.
            </PageIntro>

            <section aria-labelledby="paperwork-heading">
                <Heading level={2} id="paperwork-heading" className="sr-only">
                    Dokumenty i ich odpowiedniki
                </Heading>
                <DetailList
                    unstyled
                    className="divide-border border-border divide-y border-y"
                >
                    {PAPERWORK.map(({ paper, inSystem }) => (
                        <DetailItem
                            key={paper}
                            label={paper}
                            unstyled
                            className="grid gap-x-16 gap-y-2 py-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]"
                            labelClassName="font-heading text-lg font-bold tracking-tight"
                            valueClassName="text-muted-foreground max-w-2xl text-lg text-pretty"
                        >
                            {inSystem}
                        </DetailItem>
                    ))}
                </DetailList>
            </section>

            <section
                id="zgloszenie"
                aria-labelledby="lead-heading"
                className="grid scroll-mt-24 gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-16"
            >
                <div className="space-y-4">
                    <Heading level={2} size="lg" id="lead-heading">
                        Zgłoszenie szkoły
                    </Heading>
                    <p className="text-muted-foreground text-pretty">
                        Formularz działa, ale {BRAND_NAME} to projekt
                        demonstracyjny i nikt nie oddzwoni. Wpisz zmyślone dane:
                        zgłoszenie zobaczysz w panelu administratora.
                    </p>
                </div>

                <div className="border-border bg-card rounded-lg border p-6">
                    <SchoolLeadForm source={source ?? ''} />
                </div>
            </section>
        </div>
    );
};

export default SchoolLeadPage;
