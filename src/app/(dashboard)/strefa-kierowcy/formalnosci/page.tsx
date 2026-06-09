import type { Metadata } from 'next';
import Link from 'next/link';

import {
    BadgeCheck,
    CalendarCheck2,
    ClipboardList,
    FileCheck2,
    FileText,
    ListChecks,
    RefreshCw,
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
    title: 'Formalności - Strefa kierowcy',
    description:
        'PKK, zapis na egzamin, dokumenty, checklisty i najważniejsze kroki formalne w kursie prawa jazdy.',
};

interface FormalityShortcut {
    title: string;
    description: string;
    href: string;
    icon: LucideIcon;
    color: BgIconColor;
    badge: string;
}

interface FormalityGlossaryItem {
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

const formalityShortcuts: FormalityShortcut[] = [
    {
        title: 'PKK i start kursu',
        description:
            'Profil kandydata na kierowcę, badania, zdjęcie, dokumenty i decyzje, które warto uporządkować przed zapisem do OSK.',
        href: createLegalHref({ tag: 'pkk' }),
        icon: FileCheck2,
        color: 'blue',
        badge: 'Przed kursem',
    },
    {
        title: 'Zapis na egzamin',
        description:
            'Jak przygotować się organizacyjnie do rezerwacji terminu w WORD i co sprawdzić przed potwierdzeniem egzaminu.',
        href: createLegalHref({ tag: 'zapis-na-egzamin' }),
        icon: CalendarCheck2,
        color: 'purple',
        badge: 'WORD',
    },
    {
        title: 'Checklisty dokumentów',
        description:
            'Krótkie listy kontrolne na start kursu, przed teorią, przed praktyką i po wyniku egzaminu.',
        href: createMaterialHref({ tag: 'formalnosci', typMaterialu: 'CHECKLIST' }),
        icon: ListChecks,
        color: 'green',
        badge: 'Checklisty',
    },
    {
        title: 'Po wyniku egzaminu',
        description:
            'Co zrobić po zdanym albo niezdanym egzaminie: analiza wyniku, ponowny termin, opłata za dokument i dalszy plan.',
        href: createLegalHref({ tag: 'po-egzaminie' }),
        icon: RefreshCw,
        color: 'yellow',
        badge: 'Co dalej?',
    },
];

const glossaryItems: FormalityGlossaryItem[] = [
    {
        term: 'PKK',
        description:
            'Profil kandydata na kierowcę. Łączy dane kursanta, urzędu, szkoły jazdy i ośrodka egzaminowania.',
    },
    {
        term: 'WORD',
        description:
            'Wojewódzki ośrodek ruchu drogowego, czyli miejsce egzaminów państwowych.',
    },
    {
        term: 'OSK',
        description:
            'Ośrodek szkolenia kierowców. W Drively to szkoła jazdy, która prowadzi kurs i jazdy.',
    },
    {
        term: 'Egzamin wewnętrzny',
        description:
            'Sprawdzenie gotowości w szkole jazdy przed dopuszczeniem do egzaminu państwowego.',
    },
    {
        term: 'Egzamin państwowy',
        description:
            'Egzamin w WORD, zwykle podzielony na część teoretyczną i praktyczną.',
    },
    {
        term: 'Kod 95',
        description:
            'Oznaczenie kwalifikacji zawodowych kierowcy, ważne przy planowaniu pracy w transporcie zawodowym.',
    },
];

const FormalityGlossaryCard = ({ item }: { item: FormalityGlossaryItem }) => (
    <Card>
        <CardHeader className="space-y-2">
            <div className="flex items-center gap-2">
                <BadgeCheck
                    className="text-primary size-4 shrink-0"
                    aria-hidden="true"
                />
                <h3 className="font-bold">{item.term}</h3>
            </div>
            <p className="text-muted-foreground text-sm">
                {item.description}
            </p>
        </CardHeader>
    </Card>
);

export default async function DriverZoneFormalitiesPage() {
    const materialSection = getDriverZoneSectionByKind('EDUCATIONAL_MATERIAL');
    const legalSection = getDriverZoneSectionByKind('LEGAL_UPDATE');
    const [formalLegalUpdates, formalChecklists, pkkUpdates, resultUpdates] =
        await Promise.all([
            getDriverZonePosts({
                kind: 'LEGAL_UPDATE',
                tag: 'formalnosci',
                sort: 'NEWEST',
                limit: 3,
                offset: 0,
            }),
            getDriverZonePosts({
                kind: 'EDUCATIONAL_MATERIAL',
                tag: 'formalnosci',
                materialType: 'CHECKLIST',
                sort: 'FEATURED',
                limit: 3,
                offset: 0,
            }),
            getDriverZonePosts({
                kind: 'LEGAL_UPDATE',
                tag: 'pkk',
                sort: 'NEWEST',
                limit: 2,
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
                icon={FileText}
                title="Formalności"
                description="Praktyczny przewodnik po dokumentach, terminach i decyzjach formalnych: od PKK, przez zapis do WORD, po działania po wyniku egzaminu."
                iconColor="blue"
                backLinkHref={driverZoneRoutes.hub.format()}
                backLinkText="Wróć do Strefy kierowcy"
            >
                <Button asChild size="sm" variant="outline">
                    <Link href={driverZoneRoutes.legalUpdates.format()}>
                        Wszystkie aktualności
                    </Link>
                </Button>
            </DashboardHeader>

            <DriverZoneModerationInfo />

            <section className="grid gap-4 md:grid-cols-3">
                <DriverZoneMetricCard
                    label="Aktualności formalne"
                    value={formalLegalUpdates.totalCount}
                    description="Redakcyjne wpisy oznaczone jako formalności dla kursantów i świeżych kierowców."
                />
                <DriverZoneMetricCard
                    label="Checklisty"
                    value={formalChecklists.totalCount}
                    description="Krótkie listy kontrolne pomagające sprawdzić dokumenty i kolejne kroki."
                />
                <DriverZoneMetricCard
                    label="Słownik"
                    value={glossaryItems.length}
                    description="Najważniejsze pojęcia formalne zebrane w jednym miejscu."
                />
            </section>

            <section className="space-y-4">
                <div className="space-y-1">
                    <h2 className="text-xl font-bold">Kroki formalne</h2>
                    <p className="text-muted-foreground max-w-3xl text-sm">
                        Każda karta prowadzi do istniejących list Strefy
                        kierowcy z gotowym filtrem, więc użytkownik może od
                        razu przejść do szczegółowych wpisów.
                    </p>
                </div>
                <div className="grid gap-4 lg:grid-cols-2">
                    {formalityShortcuts.map((shortcut) => (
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

            <DriverZoneSection
                section={materialSection}
                posts={formalChecklists.items}
                showHeader={false}
                emptyTitle="Brak checklist formalnych"
                emptyDescription="Po dodaniu checklist dotyczących dokumentów i terminów pojawią się tutaj jako szybkie listy kontrolne."
            />

            <section className="grid gap-6 xl:grid-cols-2">
                <DriverZoneSection
                    section={legalSection}
                    posts={pkkUpdates.items}
                    showHeader={false}
                    emptyTitle="Brak wpisów o PKK"
                    emptyDescription="Wpisy oznaczone tagiem PKK pomogą kursantom zacząć kurs bez chaosu dokumentowego."
                />
                <DriverZoneSection
                    section={legalSection}
                    posts={resultUpdates.items}
                    showHeader={false}
                    emptyTitle="Brak wpisów po wyniku egzaminu"
                    emptyDescription="Po dodaniu wpisów o ponownym terminie albo odbiorze dokumentu pojawią się tutaj."
                />
            </section>

            <section className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                        <h2 className="text-xl font-bold">Słownik pojęć</h2>
                        <p className="text-muted-foreground max-w-3xl text-sm">
                            Krótkie definicje pomagają użytkownikowi zrozumieć
                            komunikaty urzędowe, wpisy redakcyjne i wymagania z
                            ofert pracy.
                        </p>
                    </div>
                    <Badge variant="secondary">Podstawy</Badge>
                </div>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {glossaryItems.map((item) => (
                        <FormalityGlossaryCard key={item.term} item={item} />
                    ))}
                </div>
            </section>

            <section className="rounded-xl border p-4">
                <div className="flex items-start gap-3">
                    <ClipboardList
                        className="text-primary mt-1 size-5 shrink-0"
                        aria-hidden="true"
                    />
                    <div className="space-y-1">
                        <h2 className="font-bold">
                            Następny krok produktowy
                        </h2>
                        <p className="text-muted-foreground text-sm">
                            Ten widok porządkuje formalności na bazie wpisów i
                            checklist. Docelowo można rozwinąć go w
                            interaktywne checklisty powiązane ze statusem kursu
                            i dokumentami kursanta.
                        </p>
                    </div>
                </div>
            </section>
        </div>
    );
}
