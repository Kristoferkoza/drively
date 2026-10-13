import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';

import { toSchoolPolicy, type SchoolPolicy } from '@/lib/work-permissions';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { getSchoolDashboard } from '../../lib/api/school';
import type { SchoolDashboardData } from '../../lib/schemas/dashboard';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import type { DeniedRequirement } from '../../shared/lib/area-denial';
import { canAccessOperationTab } from '../../shared/lib/school-area-navigation';
import type { SchoolOperationTabKey } from '../../shared/lib/school-area-navigation-types';

interface OperationsTabPageOptions {
    tab: SchoolOperationTabKey;
    /** The requirement the forbidden screen names back to the user. */
    denied: DeniedRequirement;
    render: (
        dashboard: SchoolDashboardData,
        schoolSlug: string,
        policy: SchoolPolicy,
    ) => ReactNode;
}

// The scaffold the single-card tabs share. `export const metadata` stays in each
// page.tsx, because Next requires it to be statically analysable.
export const renderOperationsTabPage =
    ({ tab, denied, render }: OperationsTabPageOptions) =>
    async ({ params }: { params: Promise<{ slug: string }> }) => {
        const { slug } = await params;
        const [{ schoolDetails }, dashboard] = await Promise.all([
            getSchoolAccessOrNotFound(slug),
            getSchoolDashboard(slug),
        ]);

        if (!canAccessOperationTab(schoolDetails, tab)) {
            return (
                <SchoolAreaForbidden
                    schoolSlug={slug}
                    denied={denied}
                    titleAs="h2"
                />
            );
        }
        if (!dashboard) notFound();

        return render(dashboard, slug, toSchoolPolicy(schoolDetails));
    };
