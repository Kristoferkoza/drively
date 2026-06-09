import type { Metadata } from 'next';
import Link from 'next/link';

import {
    AlertTriangle,
    ArrowRight,
    BookOpenCheck,
    CalendarCheck2,
    CheckCircle2,
    ClipboardCheck,
    ClipboardList,
    ListChecks,
    type LucideIcon,
} from 'lucide-react';

import { BgIcon, type BgIconColor } from '@/components/BgIcon';
import { DashboardHeader } from '@/components/DashboardHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import { appendQueryString, driverZoneRoutes } from '@/lib/routes';

import { DriverZoneModerationInfo } from '../components/DriverZoneModerationInfo';
import { DriverZoneSection } from '../components/DriverZoneSection';
import { getDriverZonePosts } from '../lib/api';
import { getDriverZoneSectionByKind } from '../lib/utils';

export const metadata: Metadata = {
    title: 'Egzamin - Strefa kierowcy',
    description:
        'Checklisty, plan ostatniego tygodnia, typowe błędy i materiały pomagające przygotować się do egzaminu na prawo jazdy.',
};

interface ExamShortcut {
    title: string;
    description: string;
    href: string;
    icon: LucideIcon;
    color: BgIconColor;
    badge: string;
}

interface ExamMistake {
    title: string;
    description: string;
    href: string;
}

const createMaterialHref = (params: Record<string, string>) =>
    appendQueryString(
        driverZoneRoutes.educationalMaterials.format(),
        new URLSearchParams(params),
    );

const examShortcuts: ExamShortcut[] = [
    {
        title: 'Egzamin teoretyczny',
        description:
            'Struktura egzaminu, dokumenty, powtórka zasad i materiały do ostatniego sprawdzenia wiedzy.',
        href: createMaterialHref({
            tematNauki: 'THEORY_EXAM',
            etapKursu: 'BEFORE_STATE_EXAM',
        }),
        icon: BookOpenCheck,
        color: 'purple',
        badge: 'Teoria',
    },
    {
        title: 'Egzamin praktyczny',
        description:
            'Manewry, trasy, obserwacja, rondo, parkowanie i lista rzeczy do sprawdzenia przed wyjazdem do WORD.',
        href: createMaterialHref({
            tematNauki: 'PRACTICAL_EXAM',
            etapKursu: 'BEFORE_STATE_EXAM',
        }),
        icon: ClipboardCheck,
        color: 'blue',
        badge: 'Praktyka',
    },
    {
        title: 'Checklisty przed egzaminem',
        description:
            'Krótkie listy kontrolne dla teorii, praktyki i ostatniego tygodnia przed terminem.',
        href: createMaterialHref({
            typMaterialu: 'CHECKLIST',
            etapKursu: 'BEFORE_STATE_EXAM',
        }),
        icon: ListChecks,
        color: 'green',
        badge: 'Checklisty',
    },
    {
        title: 'Po wyniku egzaminu',
        description:
            'Materiały na spokojną analizę po niezdanym egzaminie oraz pierwsze kroki po zdanym egzaminie.',
        href: createMaterialHref({
            tag: 'po-egzaminie',
        }),
        icon: CheckCircle2,
        color: 'yellow',
        badge: 'Co dalej?',
    },
];

const examMistakes: ExamMistake[] = [
    {
        title: 'Wymuszenie pierwszeństwa',
        description:
            'Przypomnij znaki, obserwację i moment podejmowania decyzji przed wjazdem na skrzyżowanie.',
        href: createMaterialHref({ tag: 'bledy-egzaminacyjne' }),
    },
    {
        title: 'Zbyt późna obserwacja',
        description:
            'Ćwicz planowanie toru jazdy, lusterka i martwe pole przed manewrem, a nie w trakcie manewru.',
        href: createMaterialHref({ tag: 'egzamin-praktyczny' }),
    },
    {
        title: 'Niepewność na rondach',
        description:
            'Połącz pracę wzrokiem, kierunkowskaz i wybór pasa z konkretnym układem ronda w mieście egzaminacyjnym.',
        href: createMaterialHref({ tag: 'ronda' }),
    },
    {
        title: 'Parkowanie bez planu',
        description:
            'Rozbij manewr na punkty obserwacyjne i sprawdzaj tor jazdy przed każdą korektą.',
        href: createMaterialHref({ tag: 'parkowanie' }),
    },
];

const ExamShortcutCard = ({ shortcut }: { shortcut: ExamShortcut }) => {
    const Icon = shortcut.icon;

    return (
        <Link href={shortcut.href} className="group block h-full rounded-xl">
            <Card className="group-hover:border-primary/40 h-full transition-colors">
                <CardHeader className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                        <BgIcon icon={Icon} color={shortcut.color} />
                        <Badge variant="secondary">{shortcut.badge}</Badge>
                    </div>
                    <div className="space-y-2">
                        <h2 className="text-lg font-bold text-balance">
                            {shortcut.title}
                        </h2>
                        <p className="text-muted-foreground text-sm">
                            {shortcut.description}
                        </p>
                    </div>
                </CardHeader>
                <CardContent>
                    <span className="text-primary inline-flex items-center gap-2 text-sm font-bold">
                        Zobacz materiały
                        <ArrowRight
                            className="size-4 shrink-0 transition-transform group-hover:translate-x-1"
                            aria-hidden="true"
                        />
                    </span>
                </CardContent>
            </Card>
        </Link>
    );
};

const ExamMistakeCard = ({ mistake }: { mistake: ExamMistake }) => (
    <Link href={mistake.href} className="group block rounded-xl">
        <Card className="group-hover:border-primary/40 h-full transition-colors">
            <CardHeader className="space-y-2">
                <div className="flex items-center gap-2">
                    <AlertTriangle
                        className="text-yellow-700 size-4 shrink-0"
                        aria-hidden="true"
                    />
                    <h3 className="font-bold">{mistake.title}</h3>
                </div>
                <p className="text-muted-foreground text-sm">
                    {mistake.description}
                </p>
            </CardHeader>
        </Card>
    </Link>
);

const ExamStatsCard = ({
    label,
    value,
    description,
}: {
    label: string;
    value: number;
    description: string;
}) => (
    <Card>
        <CardHeader className="space-y-1">
            <p className="text-muted-foreground text-sm">{label}</p>
            <p className="text-3xl font-bold">{value}</p>
        </CardHeader>
        <CardContent>
            <p className="text-muted-foreground text-sm">{description}</p>
        </CardContent>
    </Card>
);

export default async function DriverZoneExamPage() {
    const materialSection = getDriverZoneSectionByKind('EDUCATIONAL_MATERIAL');
    const [
        allExamMaterials,
        theoryMaterials,
        practicalMaterials,
        checklistMaterials,
        latestLegalUpdates,
    ] = await Promise.all([
        getDriverZonePosts({
            kind: 'EDUCATIONAL_MATERIAL',
            courseStage: 'BEFORE_STATE_EXAM',
            limit: 1,
            offset: 0,
        }),
        getDriverZonePosts({
            kind: 'EDUCATIONAL_MATERIAL',
            learningCategory: 'THEORY_EXAM',
            sort: 'FEATURED',
            limit: 3,
            offset: 0,
        }),
        getDriverZonePosts({
            kind: 'EDUCATIONAL_MATERIAL',
            learningCategory: 'PRACTICAL_EXAM',
            sort: 'FEATURED',
            limit: 3,
            offset: 0,
        }),
        getDriverZonePosts({
            kind: 'EDUCATIONAL_MATERIAL',
            materialType: 'CHECKLIST',
            courseStage: 'BEFORE_STATE_EXAM',
            sort: 'FEATURED',
            limit: 3,
            offset: 0,
        }),
        getDriverZonePosts({
            kind: 'LEGAL_UPDATE',
            legalImpactLevel: 'IMPORTANT_FOR_LEARNERS',
            sort: 'NEWEST',
            limit: 2,
            offset: 0,
        }),
    ]);

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={ClipboardCheck}
                title="Egzamin"
                description="Przygotowanie do egzaminu teoretycznego i praktycznego: checklisty, typowe błędy, ostatni tydzień nauki i aktualności, które mogą dotyczyć terminu w WORD."
                iconColor="blue"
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
                <ExamStatsCard
                    label="Materiały przed egzaminem"
                    value={allExamMaterials.totalCount}
                    description="Opublikowane treści oznaczone etapem przed egzaminem państwowym."
                />
                <ExamStatsCard
                    label="Checklisty"
                    value={checklistMaterials.totalCount}
                    description="Listy kontrolne do szybkiego sprawdzenia przed teorią lub praktyką."
                />
                <Card>
                    <CardHeader className="space-y-2">
                        <div className="flex items-center gap-2">
                            <CalendarCheck2
                                className="text-primary size-5 shrink-0"
                                aria-hidden="true"
                            />
                            <h2 className="text-lg font-bold">
                                Ostatni tydzień
                            </h2>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <p className="text-muted-foreground text-sm">
                            W ostatnich dniach skup się na powtórce zasad,
                            jednej jeździe kontrolnej, dokumentach, śnie i
                            spokojnym dojeździe do WORD.
                        </p>
                        <Button asChild size="sm" variant="outline">
                            <Link
                                href={createMaterialHref({
                                    tag: 'plan-nauki',
                                })}
                            >
                                Zobacz plan
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            </section>

            <section className="space-y-4">
                <div className="space-y-1">
                    <h2 className="text-xl font-bold">Wybierz obszar</h2>
                    <p className="text-muted-foreground max-w-3xl text-sm">
                        Linki prowadzą do istniejącej listy materiałów z
                        gotowymi filtrami, więc użytkownik może od razu zawęzić
                        wyniki dalej.
                    </p>
                </div>
                <div className="grid gap-4 lg:grid-cols-2">
                    {examShortcuts.map((shortcut) => (
                        <ExamShortcutCard
                            key={shortcut.title}
                            shortcut={shortcut}
                        />
                    ))}
                </div>
            </section>

            <section className="space-y-4">
                <div className="space-y-1">
                    <h2 className="text-xl font-bold">
                        Najczęstsze błędy do przepracowania
                    </h2>
                    <p className="text-muted-foreground max-w-3xl text-sm">
                        To szybka baza problemów, które można powiązać z
                        materiałami, jazdą kontrolną albo rozmową z
                        instruktorem.
                    </p>
                </div>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    {examMistakes.map((mistake) => (
                        <ExamMistakeCard
                            key={mistake.title}
                            mistake={mistake}
                        />
                    ))}
                </div>
            </section>

            <DriverZoneSection
                section={materialSection}
                posts={checklistMaterials.items}
                showHeader={false}
                emptyTitle="Brak checklist egzaminacyjnych"
                emptyDescription="Po dodaniu checklist do seeda albo publikacji przez moderatorów pojawią się tutaj jako szybkie materiały przed egzaminem."
            />

            <section className="grid gap-6 xl:grid-cols-2">
                <DriverZoneSection
                    section={materialSection}
                    posts={theoryMaterials.items}
                    showHeader={false}
                    emptyTitle="Brak materiałów do teorii"
                    emptyDescription="Materiały z kategorią egzaminu teoretycznego pojawią się tutaj po publikacji."
                />
                <DriverZoneSection
                    section={materialSection}
                    posts={practicalMaterials.items}
                    showHeader={false}
                    emptyTitle="Brak materiałów do praktyki"
                    emptyDescription="Materiały z kategorią egzaminu praktycznego pojawią się tutaj po publikacji."
                />
            </section>

            {latestLegalUpdates.items.length > 0 && (
                <section className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                            <h2 className="text-xl font-bold">
                                Aktualności ważne przed egzaminem
                            </h2>
                            <p className="text-muted-foreground max-w-3xl text-sm">
                                Komunikaty prawne i organizacyjne oznaczone jako
                                ważne dla kursantów.
                            </p>
                        </div>
                        <Button asChild size="sm" variant="outline">
                            <Link
                                href={appendQueryString(
                                    driverZoneRoutes.legalUpdates.format(),
                                    new URLSearchParams({
                                        poziomWplywu:
                                            'IMPORTANT_FOR_LEARNERS',
                                    }),
                                )}
                            >
                                Zobacz wszystkie
                            </Link>
                        </Button>
                    </div>
                    <DriverZoneSection
                        section={getDriverZoneSectionByKind('LEGAL_UPDATE')}
                        posts={latestLegalUpdates.items}
                        showHeader={false}
                    />
                </section>
            )}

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
                            Ten widok porządkuje treści egzaminacyjne. W
                            kolejnych iteracjach można podpiąć tu wynik
                            egzaminu, rekomendacje po problemie oraz
                            interaktywne checklisty odhaczane przez
                            użytkownika.
                        </p>
                    </div>
                </div>
            </section>
        </div>
    );
}
