import type { Metadata } from 'next';
import Link from 'next/link';

import { AlarmClock, ArrowRight, CheckCircle2 } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { DashboardHeader } from '@/components/DashboardHeader';
import { Heading } from '@/components/Heading';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { driverZoneRoutes } from '@/lib/routes';

import { ProbationScheduleCalculator } from './components/ProbationScheduleCalculator';
import {
    PROBATION_LEGAL_BASIS,
    PROBATION_OUTDATED_GUIDES_NOTE,
    probationCoverageFacts,
    probationRules,
} from './components/probation-guide-data';

export const metadata: Metadata = {
    title: 'Okres próbny - Strefa kierowcy',
    description:
        'Zasady okresu próbnego dla świeżych kierowców od 4 września 2026: zero alkoholu, punkty karne, ograniczenia B17 i kalkulator Twoich dat.',
};

const ProbationPeriodPage = () => {
    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Okres próbny"
                description="Od 4 września 2026 r. każde pierwsze prawo jazdy kat. B zaczyna się od okresu próbnego. Sprawdź, co Cię obowiązuje i do kiedy."
                backLinkHref={driverZoneRoutes.afterPassing.format()}
                backLinkText="Wróć do etapu po zdaniu"
            />

            <Card variant="summary">
                <CardHeader className="space-y-2">
                    <p className="text-primary-text text-sm font-bold">
                        Kogo dotyczy
                    </p>
                    <Heading level={2}>
                        Nowe zasady dla praw jazdy wydanych od 4 września 2026
                    </Heading>
                </CardHeader>
                <CardContent>
                    <ul className="space-y-3 text-sm">
                        {probationCoverageFacts.map((fact) => (
                            <li key={fact} className="flex gap-2">
                                <CheckCircle2
                                    className="text-primary-text mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>{fact}</span>
                            </li>
                        ))}
                    </ul>
                </CardContent>
            </Card>

            <ProbationScheduleCalculator />

            <section className="space-y-4">
                <div className="space-y-1">
                    <Heading level={2}>Zasady w pigułce</Heading>
                    <p className="text-muted-foreground max-w-3xl text-sm">
                        Najważniejsze ograniczenia i obowiązki świeżego kierowcy
                        w okresie próbnym.
                    </p>
                </div>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {probationRules.map((rule) => (
                        <Card key={rule.title}>
                            <CardHeader className="space-y-3">
                                <BgIcon icon={rule.icon} color={rule.color} />
                                <CardTitle className="text-lg">
                                    {rule.title}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-muted-foreground text-sm">
                                    {rule.description}
                                </p>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </section>

            <div className="rounded-md border p-4">
                <p className="text-sm font-bold">
                    Uwaga na nieaktualne poradniki
                </p>
                <p className="text-muted-foreground mt-1 text-sm">
                    {PROBATION_OUTDATED_GUIDES_NOTE}
                </p>
            </div>

            <div className="text-muted-foreground rounded-md border p-4 text-sm">
                {PROBATION_LEGAL_BASIS}
            </div>

            <div className="flex flex-wrap gap-3">
                <Button asChild icon={AlarmClock}>
                    <Link href={driverZoneRoutes.driverReminders.format()}>
                        Ustaw przypomnienie
                    </Link>
                </Button>
                <Button
                    asChild
                    variant="outline"
                    icon={ArrowRight}
                    iconPosition="end"
                >
                    <Link href={driverZoneRoutes.hazardTraining.format()}>
                        Szkolenie po 12 punktach
                    </Link>
                </Button>
                <Button
                    asChild
                    variant="outline"
                    icon={ArrowRight}
                    iconPosition="end"
                >
                    <Link href={driverZoneRoutes.afterPassing.format()}>
                        Materiały po zdaniu
                    </Link>
                </Button>
            </div>
        </div>
    );
};

export default ProbationPeriodPage;
