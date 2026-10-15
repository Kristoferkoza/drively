import type { SearchParams } from 'nuqs/server';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { hasCapability } from '@/lib/work-permissions';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { PassRateBreakdownSection } from './components/PassRateBreakdownSection';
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
    params: Promise<{ slug: string }>;
    searchParams: Promise<SearchParams>;
}) => {
    const { slug } = await params;
    const { limit, offset } =
        await loadSchoolPassRateSearchParams(searchParams);
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['reviews:view'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                titleAs="h2"
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }

    const practicalExamAttempts = await getSchoolPracticalExamAttempts(slug, {
        limit,
        offset,
    });

    return (
        <>
            <PassRateSummaryCards
                summary={practicalExamAttempts.summary}
                windowDays={practicalExamAttempts.windowDays}
            />
            <PassRateBreakdownSection
                breakdown={practicalExamAttempts.breakdown}
                windowDays={practicalExamAttempts.windowDays}
            />
            <PracticalExamAttemptsSection
                attempts={practicalExamAttempts.items}
                studentCardSchoolSlug={
                    hasCapability(access.capabilities, 'students:view')
                        ? slug
                        : undefined
                }
                summary={practicalExamAttempts.summary}
                totalCount={practicalExamAttempts.totalCount}
                windowDays={practicalExamAttempts.windowDays}
            />
        </>
    );
};

export default PassRatePage;
