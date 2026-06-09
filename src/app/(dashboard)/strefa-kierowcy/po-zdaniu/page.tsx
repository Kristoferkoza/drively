import type { Metadata } from 'next';
import Link from 'next/link';

import {
    BadgeCheck,
    BookOpenCheck,
    CarFront,
    Gauge,
    ShieldCheck,
    Wrench,
    type LucideIcon,
} from 'lucide-react';

import type { BgIconColor } from '@/components/BgIcon';
import { DashboardHeader } from '@/components/DashboardHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';

import { appendQueryString, driverZoneRoutes } from '@/lib/routes';

import { DriverZoneGuideCard } from '../components/DriverZoneGuideCard';
import { DriverZoneMetricCard } from '../components/DriverZoneMetricCard';
import { DriverZoneModerationInfo } from '../components/DriverZoneModerationInfo';
import { DriverZoneSection } from '../components/DriverZoneSection';
import { getDriverZonePosts } from '../lib/api';
import { getDriverZoneSectionByKind } from '../lib/utils';

export const metadata: Metadata = {
    title: 'Po zdaniu - Strefa kierowcy',
    description:
        'Pierwsze kroki po zdanym egzaminie, odbiór dokumentu, pierwszy samochód, eksploatacja auta i bezpieczna jazda po kursie.',
};

interface AfterPassingShortcut {
    title: string;
    description: string;
    href: string;
    icon: LucideIcon;
    color: BgIconColor;
    badge: string;
}

interface FreshDriverTerm {
    term: string;
    description: string;
}

const createMaterialHref = (params: Record<string, string>) =>
    appendQueryString(
        driverZoneRoutes.educationalMaterials.format(),
        new URLSearchParams(params),
    );

const createLegalHref = (params: Record<string, string>) =>
    appendQueryString(
        driverZoneRoutes.legalUpdates.format(),
        new URLSearchParams(params),
    );

const afterPassingShortcuts: AfterPassingShortcut[] = [
    {
        title: 'Odbiór prawa jazdy',
        description:
            'Opłata za dokument, status sprawy, odbiór i zasada, żeby nie zaczynać samodzielnej jazdy przed spełnieniem formalności.',
        href: createLegalHref({ tag: 'po-egzaminie' }),
        icon: BadgeCheck,
        color: 'blue',
        badge: 'Dokument',
    },
    {
        title: 'Pierwszy samochód',
        description:
            'Jak spokojnie porównać koszty, historię pojazdu, OC, przegląd i realne potrzeby świeżego kierowcy.',
        href: createMaterialHref({ tag: 'pierwszy-samochod' }),
        icon: CarFront,
        color: 'green',
        badge: 'Zakup',
    },
    {
        title: 'Eksploatacja auta',
        description:
            'Płyny, opony, światła, kontrolki, akumulator i podstawowe rzeczy, które warto sprawdzać regularnie.',
        href: createMaterialHref({ tag: 'eksploatacja' }),
        icon: Wrench,
        color: 'yellow',
        badge: 'Podstawy',
    },
    {
        title: 'Bezpieczna jazda po kursie',
        description:
            'Pierwsze trasy bez instruktora: noc, deszcz, autostrada, pasażerowie i planowanie przerw.',
        href: createMaterialHref({ tag: 'bezpieczna-jazda' }),
        icon: ShieldCheck,
        color: 'purple',
        badge: 'Nawyki',
    },
];

const freshDriverTerms: FreshDriverTerm[] = [
    {
        term: 'OC',
        description:
            'Obowiązkowe ubezpieczenie odpowiedzialności cywilnej właściciela pojazdu.',
    },
    {
        term: 'AC',
        description:
            'Dobrowolne ubezpieczenie auta, które może obejmować szkody własne albo kradzież.',
    },
    {
        term: 'Assistance',
        description:
            'Wsparcie w awarii lub kolizji, np. holowanie, auto zastępcze albo pomoc w trasie.',
    },
    {
        term: 'SKP',
        description:
            'Stacja kontroli pojazdów, na której wykonuje się okresowe badanie techniczne auta.',
    },
    {
        term: 'CEPiK',
        description:
            'Centralna ewidencja pojazdów i kierowców używana m.in. do sprawdzania danych pojazdu.',
    },
    {
        term: 'Szkoda',
        description:
            'Zdarzenie zgłaszane do ubezpieczyciela, np. kolizja, uszkodzenie pojazdu albo kradzież.',
    },
];

const FreshDriverTermCard = ({ item }: { item: FreshDriverTerm }) => (
    <Card>
        <CardHeader className="space-y-2">
            <div className="flex items-center gap-2">
                <BookOpenCheck
                    className="text-primary size-4 shrink-0"
                    aria-hidden="true"
                />
                <h3 className="font-bold">{item.term}</h3>
            </div>
            <p className="text-muted-foreground text-sm">{item.description}</p>
        </CardHeader>
    </Card>
);

export default async function DriverZoneAfterPassingPage() {
    const materialSection = getDriverZoneSectionByKind('EDUCATIONAL_MATERIAL');
    const legalSection = getDriverZoneSectionByKind('LEGAL_UPDATE');
    const [
        afterPassedMaterials,
        firstCarMaterials,
        maintenanceMaterials,
        safetyMaterials,
        legalUpdates,
    ] = await Promise.all([
        getDriverZonePosts({
            kind: 'EDUCATIONAL_MATERIAL',
            courseStage: 'AFTER_PASSED_EXAM',
            limit: 1,
            offset: 0,
        }),
        getDriverZonePosts({
            kind: 'EDUCATIONAL_MATERIAL',
            tag: 'pierwszy-samochod',
            sort: 'FEATURED',
            limit: 3,
            offset: 0,
        }),
        getDriverZonePosts({
            kind: 'EDUCATIONAL_MATERIAL',
            tag: 'eksploatacja',
            sort: 'FEATURED',
            limit: 3,
            offset: 0,
        }),
        getDriverZonePosts({
            kind: 'EDUCATIONAL_MATERIAL',
            tag: 'bezpieczna-jazda',
            sort: 'FEATURED',
            limit: 3,
            offset: 0,
        }),
        getDriverZonePosts({
            kind: 'LEGAL_UPDATE',
            tag: 'po-egzaminie',
            sort: 'NEWEST',
            limit: 2,
            offset: 0,
        }),
    ]);

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={CarFront}
                title="Po zdaniu"
                description="Przewodnik dla świeżego kierowcy: dokument, pierwsze samodzielne jazdy, zakup auta, podstawy eksploatacji i bezpieczne nawyki po kursie."
                iconColor="green"
                backLinkHref={driverZoneRoutes.hub.format()}
                backLinkText="Wróć do Strefy kierowcy"
            >
                <Button asChild size="sm" variant="outline">
                    <Link href={driverZoneRoutes.educationalMaterials.format()}>
                        Wszystkie materiały
                    </Link>
                </Button>
            </DashboardHeader>

            <DriverZoneModerationInfo />

            <section className="grid gap-4 md:grid-cols-3">
                <DriverZoneMetricCard
                    label="Materiały po zdaniu"
                    value={afterPassedMaterials.totalCount}
                    description="Treści oznaczone etapem po zdanym egzaminie i przydatne po zakończeniu kursu."
                />
                <DriverZoneMetricCard
                    label="Podstawowe obszary"
                    value={afterPassingShortcuts.length}
                    description="Dokument, auto, eksploatacja i bezpieczna jazda jako pierwsze decyzje świeżego kierowcy."
                />
                <DriverZoneMetricCard
                    label="Słownik"
                    value={freshDriverTerms.length}
                    description="Pojęcia, które pojawiają się przy aucie, ubezpieczeniu i pierwszych formalnościach."
                />
            </section>

            <section className="space-y-4">
                <div className="space-y-1">
                    <h2 className="text-xl font-bold">Pierwsze kroki</h2>
                    <p className="text-muted-foreground max-w-3xl text-sm">
                        Widok zbiera najważniejsze tematy po egzaminie i kieruje
                        do list materiałów z gotowymi filtrami.
                    </p>
                </div>
                <div className="grid gap-4 lg:grid-cols-2">
                    {afterPassingShortcuts.map((shortcut) => (
                        <DriverZoneGuideCard
                            key={shortcut.title}
                            title={shortcut.title}
                            description={shortcut.description}
                            href={shortcut.href}
                            icon={shortcut.icon}
                            color={shortcut.color}
                            badge={shortcut.badge}
                        />
                    ))}
                </div>
            </section>

            {legalUpdates.items.length > 0 && (
                <section className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                            <h2 className="text-xl font-bold">
                                Formalności po egzaminie
                            </h2>
                            <p className="text-muted-foreground max-w-3xl text-sm">
                                Wpisy redakcyjne pomagające przejść od wyniku
                                egzaminu do odbioru dokumentu i pierwszej jazdy.
                            </p>
                        </div>
                        <Button asChild size="sm" variant="outline">
                            <Link
                                href={createLegalHref({ tag: 'po-egzaminie' })}
                            >
                                Zobacz wszystkie
                            </Link>
                        </Button>
                    </div>
                    <DriverZoneSection
                        section={legalSection}
                        posts={legalUpdates.items}
                        showHeader={false}
                    />
                </section>
            )}

            <section className="grid gap-6 xl:grid-cols-2">
                <DriverZoneSection
                    section={materialSection}
                    posts={firstCarMaterials.items}
                    showHeader={false}
                    emptyTitle="Brak materiałów o pierwszym aucie"
                    emptyDescription="Poradniki o zakupie, kosztach i historii auta pojawią się tutaj po publikacji."
                />
                <DriverZoneSection
                    section={materialSection}
                    posts={maintenanceMaterials.items}
                    showHeader={false}
                    emptyTitle="Brak materiałów o eksploatacji"
                    emptyDescription="Checklisty płynów, opon, świateł i kontrolek pojawią się tutaj po publikacji."
                />
            </section>

            <DriverZoneSection
                section={materialSection}
                posts={safetyMaterials.items}
                showHeader={false}
                emptyTitle="Brak materiałów o bezpiecznej jeździe"
                emptyDescription="Treści o jeździe nocą, w deszczu i poza miastem pojawią się tutaj po publikacji."
            />

            <section className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                        <h2 className="text-xl font-bold">
                            Słownik świeżego kierowcy
                        </h2>
                        <p className="text-muted-foreground max-w-3xl text-sm">
                            Krótkie definicje pojęć, które szybko pojawiają się
                            przy pierwszym samochodzie i ubezpieczeniu.
                        </p>
                    </div>
                    <Badge variant="secondary">Po kursie</Badge>
                </div>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {freshDriverTerms.map((item) => (
                        <FreshDriverTermCard key={item.term} item={item} />
                    ))}
                </div>
            </section>

            <section className="rounded-xl border p-4">
                <div className="flex items-start gap-3">
                    <Gauge
                        className="text-primary mt-1 size-5 shrink-0"
                        aria-hidden="true"
                    />
                    <div className="space-y-1">
                        <h2 className="font-bold">Następny krok produktowy</h2>
                        <p className="text-muted-foreground text-sm">
                            Ten widok daje bazę dla świeżego kierowcy. W
                            kolejnych iteracjach można dodać przypomnienia o OC,
                            przeglądzie, oponach i terminach ważności
                            dokumentów.
                        </p>
                    </div>
                </div>
            </section>
        </div>
    );
}
