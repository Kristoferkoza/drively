import type { Metadata } from 'next';

import { getDriverZonePosts } from '@/app/(dashboard)/strefa-kierowcy/lib/api';
import { getDriverZoneSectionByKind } from '@/app/(dashboard)/strefa-kierowcy/lib/utils';
import { driverZoneRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';
import { getCurrentUserOptional } from '@/server/auth/user';

import { PublicGuideHeader } from '../components/PublicGuideHeader';
import {
    GuideShortcutsSection,
    GuideUsageNotice,
} from '../components/guideSections';
import {
    getPublicDriverZoneGlossaryTerms,
    getPublicDriverZonePosts,
} from '../lib/api';
import { FormalityContentSections } from './components/FormalityContentSections';
import { FormalityGlossarySection } from './components/FormalityGlossarySection';
import { FormalitySummarySection } from './components/FormalitySummarySection';
import { formalityShortcuts } from './components/formalityGuideData';

export const metadata: Metadata = publicPageMetadata({
    title: 'Formalności w kursie prawa jazdy - PKK, WORD, dokumenty',
    description:
        'PKK, zapis na egzamin, dokumenty, checklisty i najważniejsze kroki formalne w kursie prawa jazdy. Przewodnik bez zakładania konta.',
    canonical: driverZoneRoutes.formalities.format(),
});

const DriverZoneFormalitiesPage = async () => {
    const materialSection = getDriverZoneSectionByKind('EDUCATIONAL_MATERIAL');
    const legalSection = getDriverZoneSectionByKind('LEGAL_UPDATE');
    // QA-DESIGN-050: formalChecklists, pkkUpdates and resultUpdates feed
    // cards with personal save/complete buttons; formalLegalUpdates only
    // feeds a count and stays on the cacheable public client.
    const viewer = await getCurrentUserOptional();
    const getMaterials = viewer ? getDriverZonePosts : getPublicDriverZonePosts;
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
        getMaterials({
            kind: 'EDUCATIONAL_MATERIAL',
            tag: 'formalnosci',
            materialType: 'CHECKLIST',
            sort: 'FEATURED',
            limit: 3,
            offset: 0,
        }),
        getMaterials({
            kind: 'LEGAL_UPDATE',
            tag: 'pkk',
            sort: 'NEWEST',
            limit: 2,
            offset: 0,
        }),
        getMaterials({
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

            <GuideShortcutsSection
                title="Kroki formalne"
                description="Każda karta prowadzi do list Strefy kierowcy z gotowym filtrem, więc możesz od razu przejść do szczegółowych wpisów."
                shortcuts={formalityShortcuts}
            />

            <FormalityContentSections
                materialSection={materialSection}
                legalSection={legalSection}
                formalChecklists={formalChecklists.items}
                pkkUpdates={pkkUpdates.items}
                resultUpdates={resultUpdates.items}
            />

            <FormalityGlossarySection items={glossaryItems} />

            <GuideUsageNotice
                title="Jak korzystać z formalności?"
                description="Zacznij od PKK i dokumentów startowych, a później przejdź do checklist przed egzaminem. Po ogłoszeniu wyniku wróć do sekcji z kolejnymi krokami, żeby uporządkować termin, opłaty i odbiór dokumentu."
            />
        </div>
    );
};

export default DriverZoneFormalitiesPage;
