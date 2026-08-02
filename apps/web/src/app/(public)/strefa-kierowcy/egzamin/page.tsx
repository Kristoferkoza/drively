import type { Metadata } from 'next';

import { getDriverZoneSectionByKind } from '@/app/(dashboard)/strefa-kierowcy/lib/utils';
import { dedupeDriverZonePostsAcrossSections } from '@/app/(dashboard)/strefa-kierowcy/lib/utils/dedupePosts';
import { driverZoneRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';

import { PublicGuideHeader } from '../components/PublicGuideHeader';
import {
    getPublicDriverZoneExamMistakes,
    getPublicDriverZonePosts,
} from '../lib/api';
import { ExamLegalUpdatesSection } from './components/ExamLegalUpdatesSection';
import { ExamMaterialsSections } from './components/ExamMaterialsSections';
import { ExamMistakesSection } from './components/ExamMistakesSection';
import { ExamPreparationNotice } from './components/ExamPreparationNotice';
import { ExamShortcutsSection } from './components/ExamShortcutsSection';
import { ExamSummarySection } from './components/ExamSummarySection';
import {
    examLegalUpdatesHref,
    examShortcuts,
    lastWeekPreparationHref,
} from './components/examGuideData';

export const revalidate = 3600;

export const metadata: Metadata = publicPageMetadata({
    title: 'Egzamin na prawo jazdy - checklisty, typowe błędy, przygotowanie',
    description:
        'Checklisty, plan ostatniego tygodnia, typowe błędy na egzaminie i materiały do przygotowania. Przewodnik bez zakładania konta.',
    canonical: driverZoneRoutes.exam.format(),
});

const DriverZoneExamPage = async () => {
    const materialSection = getDriverZoneSectionByKind('EDUCATIONAL_MATERIAL');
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
        getPublicDriverZonePosts({
            kind: 'EDUCATIONAL_MATERIAL',
            learningCategory: 'THEORY_EXAM',
            sort: 'FEATURED',
            limit: 6,
            offset: 0,
        }),
        getPublicDriverZonePosts({
            kind: 'EDUCATIONAL_MATERIAL',
            learningCategory: 'PRACTICAL_EXAM',
            sort: 'FEATURED',
            limit: 6,
            offset: 0,
        }),
        getPublicDriverZonePosts({
            kind: 'EDUCATIONAL_MATERIAL',
            materialType: 'CHECKLIST',
            courseStage: 'BEFORE_STATE_EXAM',
            sort: 'FEATURED',
            limit: 6,
            offset: 0,
        }),
        getPublicDriverZonePosts({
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

            <ExamShortcutsSection shortcuts={examShortcuts} />

            <ExamMistakesSection mistakes={examMistakes} />

            <ExamMaterialsSections
                showPersonalActions={false}
                materialSection={materialSection}
                checklistMaterials={checklistMaterialsDeduped}
                theoryMaterials={theoryMaterialsDeduped}
                practicalMaterials={practicalMaterialsDeduped}
            />

            <ExamLegalUpdatesSection
                showPersonalActions={false}
                legalUpdates={latestLegalUpdates.items}
                legalUpdatesHref={examLegalUpdatesHref}
            />

            <ExamPreparationNotice />
        </div>
    );
};

export default DriverZoneExamPage;
