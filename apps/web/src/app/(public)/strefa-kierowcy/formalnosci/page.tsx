import type { Metadata } from 'next';

import { getDriverZoneSectionByKind } from '@/app/(dashboard)/strefa-kierowcy/lib/utils';
import { driverZoneRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';

import { PublicGuideHeader } from '../components/PublicGuideHeader';
import {
    getPublicDriverZoneGlossaryTerms,
    getPublicDriverZonePosts,
} from '../lib/api';
import { FormalityContentSections } from './components/FormalityContentSections';
import { FormalityGlossarySection } from './components/FormalityGlossarySection';
import { FormalityShortcutsSection } from './components/FormalityShortcutsSection';
import { FormalitySummarySection } from './components/FormalitySummarySection';
import { FormalityUsageNotice } from './components/FormalityUsageNotice';
import { formalityShortcuts } from './components/formalityGuideData';

export const revalidate = 3600;

export const metadata: Metadata = publicPageMetadata({
    title: 'Formalności w kursie prawa jazdy - PKK, WORD, dokumenty',
    description:
        'PKK, zapis na egzamin, dokumenty, checklisty i najważniejsze kroki formalne w kursie prawa jazdy. Przewodnik bez zakładania konta.',
    canonical: driverZoneRoutes.formalities.format(),
});

const DriverZoneFormalitiesPage = async () => {
    const materialSection = getDriverZoneSectionByKind('EDUCATIONAL_MATERIAL');
    const legalSection = getDriverZoneSectionByKind('LEGAL_UPDATE');
    const [
        formalLegalUpdates,
        formalChecklists,
        pkkUpdates,
        resultUpdates,
        glossaryItems,
    ] = await Promise.all([
        getPublicDriverZonePosts({
            kind: 'LEGAL_UPDATE',
            tag: 'formalnosci',
            sort: 'NEWEST',
            limit: 3,
            offset: 0,
        }),
        getPublicDriverZonePosts({
            kind: 'EDUCATIONAL_MATERIAL',
            tag: 'formalnosci',
            materialType: 'CHECKLIST',
            sort: 'FEATURED',
            limit: 3,
            offset: 0,
        }),
        getPublicDriverZonePosts({
            kind: 'LEGAL_UPDATE',
            tag: 'pkk',
            sort: 'NEWEST',
            limit: 2,
            offset: 0,
        }),
        getPublicDriverZonePosts({
            kind: 'LEGAL_UPDATE',
            tag: 'po-egzaminie',
            sort: 'NEWEST',
            limit: 2,
            offset: 0,
        }),
        getPublicDriverZoneGlossaryTerms(),
    ]);

    return (
        <div className="space-y-6">
            <PublicGuideHeader
                title="Formalności"
                description="Praktyczny przewodnik po dokumentach, terminach i decyzjach formalnych: od PKK, przez zapis do WORD, po działania po wyniku egzaminu."
                action={{
                    href: driverZoneRoutes.legalUpdates.format(),
                    label: 'Wszystkie aktualności',
                }}
            />

            <FormalitySummarySection
                formalLegalUpdatesCount={formalLegalUpdates.totalCount}
                formalChecklistsCount={formalChecklists.totalCount}
                glossaryCount={glossaryItems.length}
            />

            <FormalityShortcutsSection shortcuts={formalityShortcuts} />

            <FormalityContentSections
                showPersonalActions={false}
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
};

export default DriverZoneFormalitiesPage;
