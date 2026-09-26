import { privatePageMetadata } from '@/lib/seo/metadata';
import { isForbidden } from '@/server';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { AreaDenialState } from '../../shared/components/AreaDenialState';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { InstructorSettlementsCard } from '../components/settlements/InstructorSettlementsCard';
import { getSchoolInstructorSettlements } from '../lib/api';

export const metadata = privatePageMetadata(
    'Wypłaty instruktorów',
    'Godziny przejechane przez instruktorów w okresie i należne im kwoty.',
);

// "rozliczenie" meant three different things. This page is only
// about what the school owes its own instructors, separate from what Drively
// pays the school, and from lessons waiting to be settled.
const FinanceInstructorPayoutsPage = async ({
    params,
}: {
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;

    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['finances:view'],
        denyAs: 'tab:finances:instructors',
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

    const settlements = await getSchoolInstructorSettlements(slug);

    return (
        <>
            {isForbidden(settlements) ? (
                // finances:view opens the page, but payouts are computed from
                // lessons, so the list also needs lessons:view. A refusal is a
                // forbidden state, not an empty page (DESIGN.md §6).
                <AreaDenialState denied="section:instructor-payouts" />
            ) : (
                <InstructorSettlementsCard settlements={settlements} />
            )}
        </>
    );
};

export default FinanceInstructorPayoutsPage;
