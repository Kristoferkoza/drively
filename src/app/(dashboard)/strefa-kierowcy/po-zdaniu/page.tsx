import type { Metadata } from 'next';
import Link from 'next/link';

import { AlarmClock, CarFront } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';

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

export default async function DriverZoneAfterPassingPage() {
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

            <FreshDriverGlossarySection items={freshDriverTerms} />
        </div>
    );
}
