import type { Metadata } from 'next';
import Link from 'next/link';

import { SlidersHorizontal, Sparkles } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { driverZoneRoutes } from '@/lib/routes';

import { DriverZoneRecommendationsSection } from '../components/DriverZoneRecommendationsSection';
import { getDriverZoneRecommendations } from '../lib/api';

export const metadata: Metadata = {
    title: 'Dla mnie - Strefa kierowcy',
    description:
        'Spersonalizowane rekomendacje materiałów, aktualności i ofert pracy w Strefie kierowcy.',
};

const DriverZoneForMePage = async () => {
    const recommendations = await getDriverZoneRecommendations();

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Sparkles}
                title="Dla mnie"
                description="Materiały, aktualności i oferty pracy dobrane do Twoich preferencji w Strefie kierowcy."
                iconColor="green"
                backLinkHref={driverZoneRoutes.hub.format()}
                backLinkText="Wróć do Strefy kierowcy"
            >
                <Button asChild size="sm" variant="outline">
                    <Link href={driverZoneRoutes.preferences.format()}>
                        <SlidersHorizontal
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        Edytuj preferencje
                    </Link>
                </Button>
            </DashboardHeader>

            {!recommendations.preferenceSummary.hasPreferences && (
                <Card>
                    <CardHeader>
                        <CardTitle>
                            Uzupełnij preferencje, żeby poprawić dopasowanie
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <p className="text-muted-foreground text-sm text-balance">
                            Teraz pokazujemy najważniejsze treści z całej Strefy
                            kierowcy. Po zapisaniu miasta, kategorii prawa
                            jazdy, etapu kursu i tematów ta strona zacznie
                            działać jak osobisty skrót do najtrafniejszych
                            rzeczy.
                        </p>
                        <Button asChild>
                            <Link href={driverZoneRoutes.preferences.format()}>
                                Uzupełnij preferencje
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            )}

            <div className="space-y-8">
                {recommendations.sections.map((section) => (
                    <DriverZoneRecommendationsSection
                        key={section.id}
                        section={section}
                    />
                ))}
            </div>
        </div>
    );
};

export default DriverZoneForMePage;
