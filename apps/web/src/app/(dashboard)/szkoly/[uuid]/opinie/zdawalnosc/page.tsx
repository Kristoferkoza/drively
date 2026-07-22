import { notFound } from 'next/navigation';

import type { SearchParams } from 'nuqs/server';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

import { canAccessQualityTab } from '../../_shared/lib/schoolAreaNavigation';
import { getSchoolAccessOrNotFound } from '../../lib/access';
import { ReviewsAreaShell } from '../components/ReviewsAreaShell';
import { PassRateSummaryCards } from './components/PassRateSummaryCards';
import { PracticalExamAttemptsSection } from './components/PracticalExamAttemptsSection';
import { getSchoolPracticalExamAttempts } from './lib/api';
import { loadSchoolPassRateSearchParams } from './lib/searchParams';

export const metadata = privatePageMetadata(
    'Zdawalność szkoły',
    'Analizuj wyniki egzaminów i wskaźniki zdawalności kursantów.',
);
const PassRatePage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<SearchParams>;
}) => {
    const { uuid } = await params;
    const { limit, offset } =
        await loadSchoolPassRateSearchParams(searchParams);
    const access = await getSchoolAccessOrNotFound(uuid, {
        requireCapabilitiesAny: ['reviews:view'],
    });

    if (!canAccessQualityTab(access.schoolDetails, 'passRate')) {
        notFound();
    }

    const practicalExamAttempts = await getSchoolPracticalExamAttempts(uuid, {
        limit,
        offset,
    });

    return (
        <ReviewsAreaShell
            schoolUuid={uuid}
            policy={toSchoolPolicy(access.schoolDetails)}
        >
            <PassRateSummaryCards summary={practicalExamAttempts.summary} />
            <PracticalExamAttemptsSection
                attempts={practicalExamAttempts.items}
                summary={practicalExamAttempts.summary}
                totalCount={practicalExamAttempts.totalCount}
            />
        </ReviewsAreaShell>
    );
};

export default PassRatePage;
