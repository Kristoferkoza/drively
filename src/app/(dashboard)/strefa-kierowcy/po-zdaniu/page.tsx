import type { Metadata } from 'next';
import Link from 'next/link';

import { AlarmClock, CarFront } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';

import { driverZoneRoutes } from '@/lib/routes';

import { DriverZoneModerationInfo } from '../components/DriverZoneModerationInfo';
import { getDriverZonePosts } from '../lib/api';
import { getDriverZoneSectionByKind } from '../lib/utils';
import { AfterPassingLegalUpdatesSection } from './components/AfterPassingLegalUpdatesSection';
import { AfterPassingMaterialsSections } from './components/AfterPassingMaterialsSections';
import { AfterPassingNextStepsNotice } from './components/AfterPassingNextStepsNotice';
import { AfterPassingShortcutsSection } from './components/AfterPassingShortcutsSection';
import { AfterPassingSummarySection } from './components/AfterPassingSummarySection';
import { FreshDriverGlossarySection } from './components/FreshDriverGlossarySection';
import {
    afterPassingShortcuts,
    freshDriverTerms,
    postExamLegalUpdatesHref,
} from './components/afterPassingGuideData';

export const metadata: Metadata = {
    title: 'Po zdaniu - Strefa kierowcy',
    description:
        'Pierwsze kroki po zdanym egzaminie, odbiór dokumentu, pierwszy samochód, eksploatacja auta i bezpieczna jazda po kursie.',
};

export default async function DriverZoneAfterPassingPage() {
    const materialSection = getDriverZoneSectionByKind('EDUCATIONAL_MATERIAL');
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
                    <Link href={driverZoneRoutes.driverReminders.format()}>
                        <AlarmClock
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        Przypomnienia
                    </Link>
                </Button>
                <Button asChild size="sm" variant="outline">
                    <Link href={driverZoneRoutes.educationalMaterials.format()}>
                        Wszystkie materiały
                    </Link>
                </Button>
            </DashboardHeader>

            <DriverZoneModerationInfo />

            <AfterPassingSummarySection
                afterPassedMaterialsCount={afterPassedMaterials.totalCount}
                shortcutsCount={afterPassingShortcuts.length}
                glossaryCount={freshDriverTerms.length}
            />

            <AfterPassingShortcutsSection shortcuts={afterPassingShortcuts} />

            <AfterPassingLegalUpdatesSection
                legalUpdates={legalUpdates.items}
                legalUpdatesHref={postExamLegalUpdatesHref}
            />

            <AfterPassingMaterialsSections
                materialSection={materialSection}
                firstCarMaterials={firstCarMaterials.items}
                maintenanceMaterials={maintenanceMaterials.items}
                safetyMaterials={safetyMaterials.items}
            />

            <FreshDriverGlossarySection items={freshDriverTerms} />

            <AfterPassingNextStepsNotice />
        </div>
    );
}
