import { Percent } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { PassRateSummaryCards } from './components/PassRateSummaryCards';
import { PracticalExamAttemptsSection } from './components/PracticalExamAttemptsSection';
import { getSchoolPracticalExamAttempts } from './lib/api';

export default async function PassRatePage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    await getSchoolAccessOrNotFound(uuid, {
        requireGroupsAny: ['reviewView'],
    });

    const practicalExamAttempts = await getSchoolPracticalExamAttempts(uuid);

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Zdawalność"
                description="Analizuj realną zdawalność z praktycznych egzaminów WORD oraz historię podejść kursantów."
                icon={Percent}
                iconColor="green"
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolUuid: uuid,
                })}
                backLinkText="Wróć do strony głównej"
            />

            <PassRateSummaryCards summary={practicalExamAttempts.summary} />
            <PracticalExamAttemptsSection
                attempts={practicalExamAttempts.items}
                summary={practicalExamAttempts.summary}
            />
        </div>
    );
}
