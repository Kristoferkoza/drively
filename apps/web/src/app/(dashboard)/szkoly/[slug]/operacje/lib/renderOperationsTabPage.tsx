import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { getSchoolDashboard } from '../../lib/api';
import type { SchoolDashboardData } from '../../lib/dashboard-schemas';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import type { DeniedRequirement } from '../../shared/lib/areaDenial';
import { canAccessOperationTab } from '../../shared/lib/schoolAreaNavigation';
import type { SchoolOperationTabKey } from '../../shared/lib/schoolAreaNavigationTypes';

interface OperationsTabPageOptions {
    tab: SchoolOperationTabKey;
    /** The requirement the forbidden screen names back to the user. */
    denied: DeniedRequirement;
    render: (dashboard: SchoolDashboardData, schoolSlug: string) => ReactNode;
}

/**
 * The scaffold the single-card operations tabs share: the same access fetch,
 * the same tab check, the same dashboard fetch and the same not-found. Only the
 * tab key and the card differ, so only those are parameters.
 *
 * `export const metadata` stays in each page.tsx, because Next.js requires it
 * to be statically analysable and it cannot be returned from here.
 */
export const renderOperationsTabPage =
    ({ tab, denied, render }: OperationsTabPageOptions) =>
    async ({ params }: { params: Promise<{ slug: string }> }) => {
        const { slug } = await params;
        const [{ schoolDetails }, dashboard] = await Promise.all([
            getSchoolAccessOrNotFound(slug),
            getSchoolDashboard(slug),
        ]);

        if (!canAccessOperationTab(schoolDetails, tab)) {
            return <SchoolAreaForbidden schoolSlug={slug} denied={denied} />;
        }
        if (!dashboard) notFound();

        return render(dashboard, slug);
    };
