import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { FinancesAreaShell } from '../components/FinancesAreaShell';
import { InstructorSettlementsCard } from '../components/settlements/InstructorSettlementsCard';
import { getSchoolInstructorSettlements } from '../lib/api';

export const metadata = privatePageMetadata(
    'Wypłaty instruktorów',
    'Godziny przejechane przez instruktorów w okresie i należne im kwoty.',
);

// L26-FIN-04: "rozliczenie" meant three different things. This page is only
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
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }

    const [settlements] = await Promise.all([
        getSchoolInstructorSettlements(slug),
    ]);

    return (
        <FinancesAreaShell
            schoolSlug={slug}
            policy={toSchoolPolicy(access.schoolDetails)}
        >
            <InstructorSettlementsCard settlements={settlements} />
        </FinancesAreaShell>
    );
};

export default FinanceInstructorPayoutsPage;
