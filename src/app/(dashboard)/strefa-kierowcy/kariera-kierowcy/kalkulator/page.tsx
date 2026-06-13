import type { Metadata } from 'next';
import Link from 'next/link';

import {
    ArrowRight,
    Calculator,
    CheckCircle2,
    FileText,
    HeartPulse,
    type LucideIcon,
} from 'lucide-react';
import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

import { appendQueryString, driverZoneRoutes } from '@/lib/routes';

import { getDriverZoneCareerGoals } from '../../lib/api';
import type {
    DriverZoneCareerGoal,
    DriverZoneCareerGoalCostLevel,
} from '../../lib/schemas';

type CareerCalculatorSearchParams = {
    searchParams: Promise<SearchParams>;
};

const costLevelLabels: Record<DriverZoneCareerGoalCostLevel, string> = {
    LOW: 'Niski koszt wejścia',
    MEDIUM: 'Średni koszt wejścia',
    HIGH: 'Wysoki koszt wejścia',
};

const getSelectedGoalSlug = async (searchParams: Promise<SearchParams>) => {
    const params = await searchParams;
    const value = params.cel;

    if (Array.isArray(value)) {
        return value[0] ?? '';
    }

    return value ?? '';
};

const createGoalHref = (slug: string) =>
    appendQueryString(
        driverZoneRoutes.careerRequirementCalculator.format(),
        new URLSearchParams({ cel: slug }),
    );

const createGoalJobHref = (goal: DriverZoneCareerGoal) =>
    goal.jobOfferType
        ? appendQueryString(
              driverZoneRoutes.jobOffers.format(),
              new URLSearchParams({ typPracy: goal.jobOfferType }),
          )
        : driverZoneRoutes.jobOffers.format();

const createGoalMaterialHref = (goal: DriverZoneCareerGoal) =>
    goal.materialSearchTag
        ? appendQueryString(
              driverZoneRoutes.educationalMaterials.format(),
              new URLSearchParams({ tag: goal.materialSearchTag }),
          )
        : driverZoneRoutes.educationalMaterials.format();

const CareerGoalPicker = ({
    goals,
    selectedGoal,
}: {
    goals: DriverZoneCareerGoal[];
    selectedGoal: DriverZoneCareerGoal;
}) => (
    <section className="space-y-4">
        <div className="space-y-1">
            <h2 className="text-xl font-bold">Wybierz cel zawodowy</h2>
            <p className="text-muted-foreground max-w-3xl text-sm">
                Kalkulator pokazuje, jakie uprawnienia, dokumenty, badania i
                kolejne kroki są potrzebne, żeby dojść do wybranej ścieżki.
            </p>
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
            {goals.map((goal) => {
                const isSelected = goal.slug === selectedGoal.slug;

                return (
                    <Link
                        key={goal.uuid}
                        href={createGoalHref(goal.slug)}
                        className="block rounded-xl"
                    >
                        <Card
                            className={
                                isSelected
                                    ? 'border-primary bg-primary/5 h-full'
                                    : 'hover:border-primary/40 h-full transition-colors'
                            }
                        >
                            <CardHeader className="space-y-3">
                                <div className="flex flex-wrap gap-2">
                                    {goal.licenseCategories.map((category) => (
                                        <Badge
                                            key={category}
                                            variant="secondary"
                                        >
                                            Kat. {category}
                                        </Badge>
                                    ))}
                                    <Badge
                                        variant={
                                            isSelected ? 'default' : 'secondary'
                                        }
                                    >
                                        {costLevelLabels[goal.costLevel]}
                                    </Badge>
                                </div>
                                <CardTitle className="text-lg">
                                    {goal.title}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-muted-foreground text-sm">
                                    {goal.description}
                                </p>
                            </CardContent>
                        </Card>
                    </Link>
                );
            })}
        </div>
    </section>
);

const CareerGoalChecklist = ({
    icon: Icon,
    title,
    items,
}: {
    icon: LucideIcon;
    title: string;
    items: string[];
}) => (
    <Card>
        <CardHeader className="space-y-3">
            <div className="flex items-center gap-2">
                <Icon
                    className="text-primary size-5 shrink-0"
                    aria-hidden="true"
                />
                <CardTitle className="text-lg">{title}</CardTitle>
            </div>
        </CardHeader>
        <CardContent>
            <ul className="space-y-3 text-sm">
                {items.map((item) => (
                    <li key={item} className="flex gap-2">
                        <CheckCircle2
                            className="text-primary mt-0.5 size-4 shrink-0"
                            aria-hidden="true"
                        />
                        <span>{item}</span>
                    </li>
                ))}
            </ul>
        </CardContent>
    </Card>
);

const CareerGoalResult = ({ goal }: { goal: DriverZoneCareerGoal }) => (
    <section className="space-y-4">
        <Card>
            <CardHeader className="space-y-4">
                <div className="flex flex-wrap gap-2">
                    {goal.licenseCategories.map((category) => (
                        <Badge key={category} variant="secondary">
                            Kat. {category}
                        </Badge>
                    ))}
                    <Badge>{costLevelLabels[goal.costLevel]}</Badge>
                </div>
                <div className="space-y-2">
                    <CardTitle className="text-2xl">{goal.title}</CardTitle>
                    <p className="text-muted-foreground max-w-3xl text-sm text-balance">
                        {goal.description}
                    </p>
                </div>
            </CardHeader>
            <CardContent className="space-y-5">
                {goal.estimatedTimeline && (
                    <div className="rounded-lg border p-4">
                        <p className="text-sm font-bold">
                            Orientacyjny czas wejścia
                        </p>
                        <p className="text-muted-foreground mt-1 text-sm">
                            {goal.estimatedTimeline}
                        </p>
                    </div>
                )}

                <div className="grid gap-4 lg:grid-cols-3">
                    <CareerGoalChecklist
                        icon={CheckCircle2}
                        title="Kwalifikacje"
                        items={goal.requiredQualifications}
                    />
                    <CareerGoalChecklist
                        icon={FileText}
                        title="Dokumenty"
                        items={goal.requiredDocuments}
                    />
                    <CareerGoalChecklist
                        icon={HeartPulse}
                        title="Badania"
                        items={goal.medicalRequirements}
                    />
                </div>

                <Separator />

                <div className="space-y-3">
                    <h2 className="text-xl font-bold">
                        Proponowana kolejność działań
                    </h2>
                    <ol className="grid gap-3 lg:grid-cols-2">
                        {goal.suggestedSteps.map((step, index) => (
                            <li
                                key={step}
                                className="rounded-lg border p-4 text-sm"
                            >
                                <span className="text-muted-foreground text-xs font-bold tracking-wide uppercase">
                                    Krok {index + 1}
                                </span>
                                <p className="mt-2">{step}</p>
                            </li>
                        ))}
                    </ol>
                </div>

                <div className="flex flex-wrap gap-3">
                    <Button asChild>
                        <Link href={createGoalJobHref(goal)}>
                            Zobacz pasujące oferty
                            <ArrowRight
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                        </Link>
                    </Button>
                    <Button asChild variant="outline">
                        <Link href={createGoalMaterialHref(goal)}>
                            Materiały do tej ścieżki
                        </Link>
                    </Button>
                </div>
            </CardContent>
        </Card>
    </section>
);

export const metadata: Metadata = {
    title: 'Kalkulator celu zawodowego - Strefa kierowcy',
    description:
        'Sprawdź wymagane uprawnienia, badania i dokumenty do wybranej ścieżki pracy kierowcy.',
};

export default async function DriverZoneCareerRequirementCalculatorPage({
    searchParams,
}: CareerCalculatorSearchParams) {
    const [goals, selectedGoalSlug] = await Promise.all([
        getDriverZoneCareerGoals(),
        getSelectedGoalSlug(searchParams),
    ]);
    const selectedGoal =
        goals.find((goal) => goal.slug === selectedGoalSlug) ?? goals[0];

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Calculator}
                title="Kalkulator celu zawodowego"
                description="Wybierz, co chcesz robić za kierownicą, a Drively pokaże wymagane kategorie, kwalifikacje, dokumenty, badania i kolejne kroki."
                iconColor="green"
                backLinkHref={driverZoneRoutes.careerGuide.format()}
                backLinkText="Wróć do kariery kierowcy"
            />

            {selectedGoal ? (
                <>
                    <CareerGoalPicker
                        goals={goals}
                        selectedGoal={selectedGoal}
                    />
                    <CareerGoalResult goal={selectedGoal} />
                </>
            ) : (
                <Card>
                    <CardContent className="p-6">
                        <p className="text-muted-foreground text-sm">
                            Nie ma jeszcze aktywnych celów zawodowych. Dodaj je
                            w panelu administracyjnym, żeby kalkulator mógł
                            działać.
                        </p>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
