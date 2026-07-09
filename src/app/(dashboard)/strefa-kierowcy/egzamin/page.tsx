import type { Metadata } from 'next';
import Link from 'next/link';

import { ClipboardCheck } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';

import { driverZoneRoutes } from '@/lib/routes';

import { getDriverZoneExamMistakes, getDriverZonePosts } from '../lib/api';
import { getDriverZoneSectionByKind } from '../lib/utils';
import { dedupeDriverZonePostsAcrossSections } from '../lib/utils/dedupePosts';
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

export const metadata: Metadata = {
    title: 'Egzamin - Strefa kierowcy',
    description:
        'Checklisty, plan ostatniego tygodnia, typowe błędy i materiały pomagające przygotować się do egzaminu na prawo jazdy.',
};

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
        getDriverZonePosts({
            kind: 'EDUCATIONAL_MATERIAL',
            courseStage: 'BEFORE_STATE_EXAM',
            limit: 1,
            offset: 0,
        }),
        getDriverZonePosts({
            kind: 'EDUCATIONAL_MATERIAL',
            learningCategory: 'THEORY_EXAM',
            sort: 'FEATURED',
            limit: 6,
            offset: 0,
        }),
        getDriverZonePosts({
            kind: 'EDUCATIONAL_MATERIAL',
            learningCategory: 'PRACTICAL_EXAM',
            sort: 'FEATURED',
            limit: 6,
            offset: 0,
        }),
        getDriverZonePosts({
            kind: 'EDUCATIONAL_MATERIAL',
            materialType: 'CHECKLIST',
            courseStage: 'BEFORE_STATE_EXAM',
            sort: 'FEATURED',
            limit: 6,
            offset: 0,
        }),
        getDriverZonePosts({
            kind: 'LEGAL_UPDATE',
            legalImpactLevel: 'IMPORTANT_FOR_LEARNERS',
            sort: 'NEWEST',
            limit: 2,
            offset: 0,
        }),
        getDriverZoneExamMistakes(),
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
            <DashboardHeader
                icon={ClipboardCheck}
                title="Egzamin"
                description="Przygotowanie do egzaminu teoretycznego i praktycznego: checklisty, typowe błędy, ostatni tydzień nauki i aktualności, które mogą dotyczyć terminu w WORD."
                iconColor="blue"
                backLinkHref={driverZoneRoutes.hub.format()}
                backLinkText="Wróć do Strefy kierowcy"
            >
                <Button asChild size="sm" variant="outline">
                    <Link href={driverZoneRoutes.educationalMaterials.format()}>
                        Wszystkie materiały
                    </Link>
                </Button>
            </DashboardHeader>

            <ExamSummarySection
                allExamMaterialsCount={allExamMaterials.totalCount}
                checklistMaterialsCount={checklistMaterials.totalCount}
                lastWeekPreparationHref={lastWeekPreparationHref}
            />

            <ExamShortcutsSection shortcuts={examShortcuts} />

            <ExamMistakesSection mistakes={examMistakes} />

            <ExamMaterialsSections
                materialSection={materialSection}
                checklistMaterials={checklistMaterialsDeduped}
                theoryMaterials={theoryMaterialsDeduped}
                practicalMaterials={practicalMaterialsDeduped}
            />

            <ExamLegalUpdatesSection
                legalUpdates={latestLegalUpdates.items}
                legalUpdatesHref={examLegalUpdatesHref}
            />

            <ExamPreparationNotice />
        </div>
    );
};

export default DriverZoneExamPage;
