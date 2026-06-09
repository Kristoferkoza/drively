import type { Metadata } from 'next';
import Link from 'next/link';

import {
    ArrowRight,
    BadgeCheck,
    Banknote,
    BriefcaseBusiness,
    Clock3,
    FileCheck2,
    GraduationCap,
    MapPinned,
    Route,
    ShieldCheck,
    type LucideIcon,
} from 'lucide-react';

import { BgIcon, type BgIconColor } from '@/components/BgIcon';
import { DashboardHeader } from '@/components/DashboardHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';

import { appendQueryString, driverZoneRoutes } from '@/lib/routes';

import { DriverZoneModerationInfo } from '../components/DriverZoneModerationInfo';
import { DriverZoneSection } from '../components/DriverZoneSection';
import { getDriverZonePosts } from '../lib/api';
import { getDriverZoneSectionByKind } from '../lib/utils';

export const metadata: Metadata = {
    title: 'Kariera kierowcy - Strefa kierowcy',
    description:
        'Przewodnik po ścieżkach zawodowych kierowcy, kwalifikacjach dodatkowych i pierwszej pracy za kierownicą.',
};

interface CareerPath {
    category: string;
    title: string;
    description: string;
    examples: string[];
    href: string;
    color: BgIconColor;
}

interface Qualification {
    title: string;
    description: string;
    icon: LucideIcon;
}

interface ComparisonRow {
    path: string;
    requirements: string;
    entryCost: string;
    timeline: string;
    workType: string;
    strengths: string;
}

const createMaterialHref = (params: Record<string, string>) =>
    appendQueryString(
        driverZoneRoutes.educationalMaterials.format(),
        new URLSearchParams(params),
    );

const createJobOfferHref = (params: Record<string, string>) =>
    appendQueryString(
        driverZoneRoutes.jobOffers.format(),
        new URLSearchParams(params),
    );

const careerPaths: CareerPath[] = [
    {
        category: 'B',
        title: 'Dostawy miejskie i kurierka',
        description:
            'Najkrótsza ścieżka wejścia w zawodową jazdę: dostawy lokalne, auta dostawcze i praca zmianowa.',
        examples: ['Kurier', 'Dostawca', 'Przedstawiciel mobilny'],
        href: createJobOfferHref({ typPracy: 'DELIVERY_DRIVER' }),
        color: 'blue',
    },
    {
        category: 'C',
        title: 'Dystrybucja regionalna',
        description:
            'Przejście do pojazdów ciężarowych, tras lokalnych i regionalnych oraz pracy z dokumentami przewozowymi.',
        examples: ['Dystrybucja', 'Zaopatrzenie', 'Transport regionalny'],
        href: createJobOfferHref({ typPracy: 'DRIVER_CATEGORY_C' }),
        color: 'green',
    },
    {
        category: 'C+E',
        title: 'Transport ciężki i międzynarodowy',
        description:
            'Najbardziej rozbudowana ścieżka zawodowa: zestawy, trasy międzynarodowe, tachograf i planowanie odpoczynku.',
        examples: ['Zestawy', 'Transport UE', 'Spedycja kontraktowa'],
        href: createJobOfferHref({ typPracy: 'DRIVER_CATEGORY_CE' }),
        color: 'purple',
    },
    {
        category: 'D',
        title: 'Przewóz osób',
        description:
            'Autobusy miejskie, linie regularne i przewozy specjalne z naciskiem na bezpieczeństwo pasażerów.',
        examples: ['Komunikacja miejska', 'Linie lokalne', 'Przewozy szkolne'],
        href: createJobOfferHref({ typPracy: 'BUS_DRIVER' }),
        color: 'yellow',
    },
    {
        category: 'T',
        title: 'Rolnictwo i prace specjalistyczne',
        description:
            'Ścieżka dla osób, które łączą uprawnienia z pracą sezonową, techniczną albo gospodarczą.',
        examples: ['Rolnictwo', 'Prace sezonowe', 'Obsługa sprzętu'],
        href: createMaterialHref({ tag: 'kwalifikacje' }),
        color: 'gray',
    },
];

const qualifications: Qualification[] = [
    {
        title: 'Kod 95',
        description:
            'Potwierdzenie kwalifikacji zawodowej wymagane w wielu pracach w transporcie drogowym.',
        icon: BadgeCheck,
    },
    {
        title: 'Karta kierowcy',
        description:
            'Dokument potrzebny do rejestrowania czasu pracy w tachografie cyfrowym.',
        icon: FileCheck2,
    },
    {
        title: 'Badania lekarskie i psychologiczne',
        description:
            'Częsty warunek rozpoczęcia pracy, szczególnie przy przewozie rzeczy i osób.',
        icon: ShieldCheck,
    },
    {
        title: 'Szkolenie okresowe',
        description:
            'Regularne odświeżenie kwalifikacji, które pomaga utrzymać uprawnienia zawodowe.',
        icon: Clock3,
    },
];

const comparisonRows: ComparisonRow[] = [
    {
        path: 'Kat. B',
        requirements:
            'Prawo jazdy B, dobra organizacja dnia, znajomość miasta.',
        entryCost: 'Niski',
        timeline: 'Najszybszy start po zdobyciu prawa jazdy.',
        workType: 'Dostawy, kurierka, trasy lokalne.',
        strengths: 'Dużo ofert wejściowych i elastyczne grafiki.',
    },
    {
        path: 'Kat. C',
        requirements: 'Kategoria C, badania i zwykle kwalifikacja zawodowa.',
        entryCost: 'Średni',
        timeline: 'Wymaga dodatkowego kursu i dokumentów.',
        workType: 'Dystrybucja, zaopatrzenie, transport regionalny.',
        strengths: 'Stabilniejsze trasy i większa specjalizacja.',
    },
    {
        path: 'Kat. C+E',
        requirements:
            'Kategoria C+E, kwalifikacje, karta kierowcy i praca z tachografem.',
        entryCost: 'Wysoki',
        timeline: 'Najdłuższe wejście, ale największy zakres ofert.',
        workType: 'Zestawy, transport ciężki i międzynarodowy.',
        strengths: 'Najszersza ścieżka rozwoju w transporcie.',
    },
    {
        path: 'Kat. D',
        requirements:
            'Kategoria D, kwalifikacje, badania i odpowiedzialność za pasażerów.',
        entryCost: 'Wysoki',
        timeline:
            'Dodatkowy kurs i formalności podobne do transportu zawodowego.',
        workType: 'Autobusy miejskie, linie lokalne, przewozy specjalne.',
        strengths: 'Czytelne standardy pracy i stabilne zapotrzebowanie.',
    },
];

const CareerPathCard = ({ path }: { path: CareerPath }) => (
    <Link href={path.href} className="group block h-full rounded-xl">
        <Card className="group-hover:border-primary/40 h-full transition-colors">
            <CardHeader className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                    <BgIcon icon={Route} color={path.color} />
                    <Badge variant="secondary">Kat. {path.category}</Badge>
                </div>
                <div className="space-y-2">
                    <h2 className="text-lg font-bold text-balance">
                        {path.title}
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        {path.description}
                    </p>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2">
                    {path.examples.map((example) => (
                        <Badge key={example} variant="default">
                            {example}
                        </Badge>
                    ))}
                </div>
                <span className="text-primary inline-flex items-center gap-2 text-sm font-bold">
                    Zobacz powiązane oferty
                    <ArrowRight
                        className="size-4 shrink-0 transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                    />
                </span>
            </CardContent>
        </Card>
    </Link>
);

const QualificationCard = ({ item }: { item: Qualification }) => {
    const Icon = item.icon;

    return (
        <Card>
            <CardHeader className="space-y-3">
                <BgIcon icon={Icon} color="green" />
                <div className="space-y-2">
                    <h3 className="font-bold">{item.title}</h3>
                    <p className="text-muted-foreground text-sm">
                        {item.description}
                    </p>
                </div>
            </CardHeader>
        </Card>
    );
};

export default async function DriverZoneCareerGuidePage() {
    const [careerMaterials, professionalJobOffers, entryJobOffers] =
        await Promise.all([
            getDriverZonePosts({
                kind: 'EDUCATIONAL_MATERIAL',
                tag: 'kariera',
                sort: 'FEATURED',
                limit: 3,
                offset: 0,
            }),
            getDriverZonePosts({
                kind: 'JOB_OFFER',
                jobWorkMode: 'INTERNATIONAL',
                sort: 'FEATURED',
                limit: 3,
                offset: 0,
            }),
            getDriverZonePosts({
                kind: 'JOB_OFFER',
                jobExperienceLevel: 'NO_EXPERIENCE',
                sort: 'FEATURED',
                limit: 3,
                offset: 0,
            }),
        ]);

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Route}
                title="Kariera kierowcy"
                description="Przewodnik po ścieżkach zawodowych: od pierwszych dostaw po transport ciężki, kwalifikacje dodatkowe i pierwszą pracę jako kierowca."
                iconColor="green"
                backLinkHref={driverZoneRoutes.hub.format()}
                backLinkText="Wróć do Strefy kierowcy"
            >
                <Button asChild size="sm" variant="outline">
                    <Link href={driverZoneRoutes.jobOffers.format()}>
                        Przeglądaj oferty
                    </Link>
                </Button>
            </DashboardHeader>

            <DriverZoneModerationInfo />

            <section className="grid gap-4 md:grid-cols-3">
                <Card variant="summary">
                    <CardHeader className="space-y-2">
                        <BgIcon icon={GraduationCap} color="green" />
                        <h2 className="text-lg font-bold">Zacznij od celu</h2>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground text-sm">
                            Wybierz typ pracy, a potem sprawdź brakujące
                            kategorie, kwalifikacje, badania i dokumenty.
                        </p>
                    </CardContent>
                </Card>
                <Card variant="summary">
                    <CardHeader className="space-y-2">
                        <BgIcon icon={Banknote} color="yellow" />
                        <h2 className="text-lg font-bold">Porównaj wejście</h2>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground text-sm">
                            Ścieżki różnią się kosztem, czasem wejścia,
                            odpowiedzialnością i typowym rytmem pracy.
                        </p>
                    </CardContent>
                </Card>
                <Card variant="summary">
                    <CardHeader className="space-y-2">
                        <BgIcon icon={MapPinned} color="blue" />
                        <h2 className="text-lg font-bold">Sprawdź rynek</h2>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground text-sm">
                            Oferty w Strefie kierowcy pomagają zobaczyć, które
                            wymagania powtarzają się u pracodawców.
                        </p>
                    </CardContent>
                </Card>
            </section>

            <section className="space-y-4">
                <div className="space-y-1">
                    <h2 className="text-xl font-bold">
                        Przewodnik kariery po kategoriach
                    </h2>
                    <p className="text-muted-foreground max-w-3xl text-sm">
                        Każda karta prowadzi do powiązanych ofert albo
                        materiałów, ale samo porównanie zostaje widoczne już na
                        tej stronie.
                    </p>
                </div>
                <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
                    {careerPaths.map((path) => (
                        <CareerPathCard key={path.category} path={path} />
                    ))}
                </div>
            </section>

            <section className="space-y-4">
                <div className="space-y-1">
                    <h2 className="text-xl font-bold">
                        Porównanie ścieżek zawodowych
                    </h2>
                    <p className="text-muted-foreground max-w-3xl text-sm">
                        To szybkie zestawienie pomaga ocenić, czy użytkownik
                        potrzebuje kolejnej kategorii, kwalifikacji albo
                        dodatkowego przygotowania przed aplikowaniem.
                    </p>
                </div>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Ścieżka</TableHead>
                            <TableHead>Wymagania</TableHead>
                            <TableHead>Koszt wejścia</TableHead>
                            <TableHead>Czas wejścia</TableHead>
                            <TableHead>Typ pracy</TableHead>
                            <TableHead>Plus</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {comparisonRows.map((row) => (
                            <TableRow key={row.path}>
                                <TableCell className="font-bold">
                                    {row.path}
                                </TableCell>
                                <TableCell>{row.requirements}</TableCell>
                                <TableCell>{row.entryCost}</TableCell>
                                <TableCell>{row.timeline}</TableCell>
                                <TableCell>{row.workType}</TableCell>
                                <TableCell>{row.strengths}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </section>

            <section className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                        <h2 className="text-xl font-bold">
                            Kwalifikacje dodatkowe
                        </h2>
                        <p className="text-muted-foreground max-w-3xl text-sm">
                            Krótka baza pojęć potrzebnych przy przejściu z jazdy
                            prywatnej do zawodowej.
                        </p>
                    </div>
                    <Button asChild size="sm" variant="outline">
                        <Link
                            href={createMaterialHref({ tag: 'kwalifikacje' })}
                        >
                            Materiały o kwalifikacjach
                        </Link>
                    </Button>
                </div>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    {qualifications.map((item) => (
                        <QualificationCard key={item.title} item={item} />
                    ))}
                </div>
            </section>

            <section className="grid gap-6 xl:grid-cols-2">
                <DriverZoneSection
                    section={getDriverZoneSectionByKind('EDUCATIONAL_MATERIAL')}
                    posts={careerMaterials.items}
                    showHeader={false}
                    emptyTitle="Brak materiałów kariery"
                    emptyDescription="Materiały oznaczone tagiem kariery pojawią się tutaj po publikacji."
                />
                <DriverZoneSection
                    section={getDriverZoneSectionByKind('JOB_OFFER')}
                    posts={entryJobOffers.items}
                    showHeader={false}
                    emptyTitle="Brak ofert wejściowych"
                    emptyDescription="Oferty bez wymaganego doświadczenia pojawią się tutaj po publikacji."
                />
            </section>

            <section className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                        <h2 className="text-xl font-bold">
                            Transport międzynarodowy i ciężki
                        </h2>
                        <p className="text-muted-foreground max-w-3xl text-sm">
                            Przykładowe ogłoszenia dla użytkowników, którzy
                            myślą o dalszej ścieżce po kategoriach C lub C+E.
                        </p>
                    </div>
                    <Button asChild size="sm" variant="outline">
                        <Link
                            href={createJobOfferHref({
                                trybPracy: 'INTERNATIONAL',
                            })}
                        >
                            Więcej ofert
                        </Link>
                    </Button>
                </div>
                <DriverZoneSection
                    section={getDriverZoneSectionByKind('JOB_OFFER')}
                    posts={professionalJobOffers.items}
                    showHeader={false}
                    emptyTitle="Brak ofert międzynarodowych"
                    emptyDescription="Oferty z trybem międzynarodowym pojawią się tutaj po publikacji."
                />
            </section>

            <section className="rounded-xl border p-4">
                <div className="flex items-start gap-3">
                    <BriefcaseBusiness
                        className="text-primary mt-1 size-5 shrink-0"
                        aria-hidden="true"
                    />
                    <div className="space-y-1">
                        <h2 className="font-bold">
                            Pierwsza praca jako kierowca
                        </h2>
                        <p className="text-muted-foreground text-sm">
                            Przed aplikowaniem przygotuj dokumenty, sprawdź typ
                            umowy, system pracy, sposób rozliczania tras,
                            wymagane badania oraz to, czy firma jasno opisuje
                            wdrożenie na stanowisku.
                        </p>
                    </div>
                </div>
            </section>
        </div>
    );
}
