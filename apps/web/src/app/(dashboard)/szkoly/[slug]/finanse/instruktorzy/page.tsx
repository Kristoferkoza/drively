import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

import { canAccessFinanceTab } from '../../_shared/lib/schoolAreaNavigationAccess';
import { getSchoolAccessOrNotFound } from '../../lib/access';
import { FinancesAreaShell } from '../components/FinancesAreaShell';
import { InstructorSettlementsCard } from '../components/settlements/InstructorSettlementsCard';
import { getSchoolInstructorSettlements } from '../lib/api';

export const metadata = privatePageMetadata(
    'Wypłaty instruktorów',
    'Godziny przejechane przez instruktorów w okresie i należne im kwoty.',
);

// L26-FIN-04: "rozliczenie" meant three different things. This page is only
// about what the school owes its own instructors — separate from what Drively
// pays the school, and from lessons waiting to be settled.
const FinanceInstructorPayoutsPage = async ({
    params,
}: {
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;

    const [access, settlements] = await Promise.all([
        getSchoolAccessOrNotFound(slug, {
            requireCapabilitiesAny: ['finances:view'],
        }),
        getSchoolInstructorSettlements(slug),
    ]);

    if (!canAccessFinanceTab(access.schoolDetails, 'instructorPayouts')) {
        notFound();
    }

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
