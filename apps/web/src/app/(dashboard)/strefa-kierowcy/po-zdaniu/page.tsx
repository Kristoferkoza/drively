import type { Metadata } from 'next';
import Link from 'next/link';

import { AlarmClock, ArrowRight, CarFront } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import { driverZoneRoutes } from '@/lib/routes';

import { getDriverZonePosts } from '../lib/api';
import { AfterPassingLegalUpdatesSection } from './components/AfterPassingLegalUpdatesSection';
import { AfterPassingMaterialsSections } from './components/AfterPassingMaterialsSections';
import { FreshDriverGlossarySection } from './components/FreshDriverGlossarySection';
import {
    freshDriverTerms,
    postExamLegalUpdatesHref,
} from './components/afterPassingGuideData';

export const metadata: Metadata = {
    title: 'Po zdaniu - Strefa kierowcy',
    description:
        'Pierwsze kroki po zdanym egzaminie, odbiór dokumentu, pierwszy samochód, eksploatacja auta i bezpieczna jazda po kursie.',
};

const DriverZoneAfterPassingPage = async () => {
    const legalUpdates = await getDriverZonePosts({
        kind: 'LEGAL_UPDATE',
        tag: 'po-egzaminie',
        sort: 'NEWEST',
        limit: 2,
        offset: 0,
    });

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
                    <Link href={driverZoneRoutes.driverReminders.format()}>
                        <AlarmClock
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        Przypomnienia
                    </Link>
                </Button>
            </DashboardHeader>

            <AfterPassingLegalUpdatesSection
                legalUpdates={legalUpdates.items}
                legalUpdatesHref={postExamLegalUpdatesHref}
            />

            <AfterPassingMaterialsSections />

            <Card variant="summary">
                <CardHeader className="space-y-2">
                    <p className="text-primary-text text-sm font-bold">
                        Nowe przepisy od 3 września 2026
                    </p>
                    <h2 className="text-xl font-bold">
                        Okres próbny świeżego kierowcy
                    </h2>
                </CardHeader>
                <CardContent className="space-y-4">
                    <p className="text-muted-foreground max-w-3xl text-sm">
                        Pierwsze prawo jazdy kat. B wydane od 3 września 2026 r.
                        zaczyna się od okresu próbnego: zero alkoholu,
                        ostrzejsze zasady punktowe i łatwiejsze przedłużenie
                        albo cofnięcie uprawnień. Sprawdź, które daty dotyczą
                        Ciebie.
                    </p>
                    <Button asChild size="sm">
                        <Link href={driverZoneRoutes.probationPeriod.format()}>
                            Sprawdź swój okres próbny
                            <ArrowRight
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                        </Link>
                    </Button>
                </CardContent>
            </Card>

            <FreshDriverGlossarySection items={freshDriverTerms} />
        </div>
    );
};

export default DriverZoneAfterPassingPage;
