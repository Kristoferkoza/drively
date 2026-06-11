import type { Metadata } from 'next';
import Link from 'next/link';

import { FileText } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';

import { driverZoneRoutes } from '@/lib/routes';

import { DriverZoneModerationInfo } from '../components/DriverZoneModerationInfo';
import { getDriverZonePosts } from '../lib/api';
import { getDriverZoneSectionByKind } from '../lib/utils';
import { FormalityContentSections } from './components/FormalityContentSections';
import { FormalityGlossarySection } from './components/FormalityGlossarySection';
import { FormalityShortcutsSection } from './components/FormalityShortcutsSection';
import { FormalitySummarySection } from './components/FormalitySummarySection';
import { FormalityUsageNotice } from './components/FormalityUsageNotice';
import {
    formalityShortcuts,
    glossaryItems,
} from './components/formalityGuideData';

export const metadata: Metadata = {
    title: 'Formalności - Strefa kierowcy',
    description:
        'PKK, zapis na egzamin, dokumenty, checklisty i najważniejsze kroki formalne w kursie prawa jazdy.',
};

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

            <FormalitySummarySection
                formalLegalUpdatesCount={formalLegalUpdates.totalCount}
                formalChecklistsCount={formalChecklists.totalCount}
                glossaryCount={glossaryItems.length}
            />

            <FormalityShortcutsSection shortcuts={formalityShortcuts} />

            <FormalityContentSections
                materialSection={materialSection}
                legalSection={legalSection}
                formalChecklists={formalChecklists.items}
                pkkUpdates={pkkUpdates.items}
                resultUpdates={resultUpdates.items}
            />

            <FormalityGlossarySection items={glossaryItems} />

            <FormalityUsageNotice />
        </div>
    );
}
