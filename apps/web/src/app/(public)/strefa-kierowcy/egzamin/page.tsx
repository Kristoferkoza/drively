import type { Metadata } from 'next';

import { getDriverZonePosts } from '@/app/(dashboard)/strefa-kierowcy/lib/api';
import { getDriverZoneSectionByKind } from '@/app/(dashboard)/strefa-kierowcy/lib/utils';
import { dedupeDriverZonePostsAcrossSections } from '@/app/(dashboard)/strefa-kierowcy/lib/utils/dedupePosts';
import { driverZoneRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';
import { getCurrentUserOptional } from '@/server/auth/user';

import { PublicGuideHeader } from '../components/PublicGuideHeader';
import {
    GuideLegalUpdatesSection,
    GuideShortcutsSection,
    GuideUsageNotice,
} from '../components/guideSections';
import {
    getPublicDriverZoneExamMistakes,
    getPublicDriverZonePosts,
} from '../lib/api';
import { ExamMaterialsSections } from './components/ExamMaterialsSections';
import { ExamMistakesSection } from './components/ExamMistakesSection';
import { ExamSummarySection } from './components/ExamSummarySection';
import {
    examLegalUpdatesHref,
    examShortcuts,
    lastWeekPreparationHref,
} from './components/examGuideData';

export const metadata: Metadata = publicPageMetadata({
    title: 'Egzamin na prawo jazdy - checklisty, typowe błędy, przygotowanie',
    description:
        'Checklisty, plan ostatniego tygodnia, typowe błędy na egzaminie i materiały do przygotowania. Przewodnik bez zakładania konta.',
    canonical: driverZoneRoutes.exam.format(),
});

const DriverZoneExamPage = async () => {
    const materialSection = getDriverZoneSectionByKind('EDUCATIONAL_MATERIAL');
    // QA-DESIGN-050: the four fetches below feed cards that render personal
    // save/complete buttons, so a signed-in reader needs them read through
    // the authenticated client or every card lies about being unsaved.
    // `allExamMaterials` only feeds a count, so it stays on the cacheable
    // public client regardless of who is reading.
    const viewer = await getCurrentUserOptional();
    const getMaterials = viewer ? getDriverZonePosts : getPublicDriverZonePosts;
    const [
        allExamMaterials,
        theoryMaterials,
        practicalMaterials,
        checklistMaterials,
        latestLegalUpdates,
        examMistakes,
    ] = await Promise.all([
        getPublicDriverZonePosts({
            kind: 'EDUCATIONAL_MATERIAL',
            courseStage: 'BEFORE_STATE_EXAM',
            limit: 1,
            offset: 0,
        }),
        getMaterials({
            kind: 'EDUCATIONAL_MATERIAL',
            learningCategory: 'THEORY_EXAM',
            sort: 'FEATURED',
            limit: 6,
            offset: 0,
        }),
        getMaterials({
            kind: 'EDUCATIONAL_MATERIAL',
            learningCategory: 'PRACTICAL_EXAM',
            sort: 'FEATURED',
            limit: 6,
            offset: 0,
        }),
        getMaterials({
            kind: 'EDUCATIONAL_MATERIAL',
            materialType: 'CHECKLIST',
            courseStage: 'BEFORE_STATE_EXAM',
            sort: 'FEATURED',
            limit: 6,
            offset: 0,
        }),
        getMaterials({
            kind: 'LEGAL_UPDATE',
            legalImpactLevel: 'IMPORTANT_FOR_LEARNERS',
            sort: 'NEWEST',
            limit: 2,
            offset: 0,
        }),
        getPublicDriverZoneExamMistakes(),
    ]);

    const [
        checklistMaterialsDeduped,
        theoryMaterialsDeduped,
        practicalMaterialsDeduped,
    ] = dedupeDriverZonePostsAcrossSections(
        [
            checklistMaterials.items,
            theoryMaterials.items,
            practicalMaterials.items,
        ],
        3,
    );

    return (
        <div className="space-y-6">
            <PublicGuideHeader
                title="Egzamin"
                description="Przygotowanie do egzaminu teoretycznego i praktycznego: checklisty, typowe błędy, ostatni tydzień nauki i aktualności, które mogą dotyczyć terminu w WORD."
                action={{
                    href: driverZoneRoutes.educationalMaterials.format(),
                    label: 'Wszystkie materiały',
                }}
            />

            <ExamSummarySection
                allExamMaterialsCount={allExamMaterials.totalCount}
                checklistMaterialsCount={checklistMaterials.totalCount}
                lastWeekPreparationHref={lastWeekPreparationHref}
            />

            <GuideShortcutsSection
                title="Wybierz obszar"
                description="Przejdź od razu do materiałów związanych z teorią, praktyką, checklistami albo kolejnymi krokami po ogłoszeniu wyniku."
                shortcuts={examShortcuts}
            />

            <ExamMistakesSection mistakes={examMistakes} />

            <ExamMaterialsSections
                materialSection={materialSection}
                checklistMaterials={checklistMaterialsDeduped}
                theoryMaterials={theoryMaterialsDeduped}
                practicalMaterials={practicalMaterialsDeduped}
            />

            <GuideLegalUpdatesSection
                title="Aktualności ważne przed egzaminem"
                description="Komunikaty prawne i organizacyjne oznaczone jako ważne dla kursantów."
                legalUpdates={latestLegalUpdates.items}
                legalUpdatesHref={examLegalUpdatesHref}
            />

            <GuideUsageNotice
                title="Jak korzystać z tej strony?"
                description="Zacznij od checklisty, a później wybierz materiały do teorii lub praktyki według tego, co sprawia Ci najwięcej trudności. Po egzaminie wróć do sekcji z analizą wyniku i kolejnymi krokami."
            />
        </div>
    );
};

export default DriverZoneExamPage;
