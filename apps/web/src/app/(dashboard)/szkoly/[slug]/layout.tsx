import Link from 'next/link';

import { Building2 } from 'lucide-react';

import { EmptyStateAction } from '@/components/EmptyState';
import { ForbiddenState } from '@/components/ForbiddenState';

import { dashboardRoutes, schoolRoutes } from '@/lib/routes';

import { getDashboardNavState } from '../../lib/api';
import { SchoolSwitcher } from './components/SchoolSwitcher';
import { getSchoolAccessOrForbidden, isSchoolAreaDenied } from './lib/access';
import { describeAreaDenial } from './shared/lib/area-denial';

// School context on every page: a person working at two schools could stand on a
// student list with nothing saying which school it was. The bar is chrome, not
// content, so it disappears in print. A no-membership slug is denied here.
const SchoolAreaLayout = async ({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    // The nav state, not the membership list: the dashboard layout above has
    // already asked for it, so `cache` hands this one the same promise instead
    // of spending a second request for the same schools.
    const [access, navState] = await Promise.all([
        getSchoolAccessOrForbidden(slug),
        getDashboardNavState(),
    ]);

    if (isSchoolAreaDenied(access)) {
        const { title, description } = describeAreaDenial(access.requirement);
        return (
            <ForbiddenState
                title={title}
                description={description}
                titleAs="h1"
                action={
                    <EmptyStateAction href={dashboardRoutes.home.format()}>
                        Wróć do strony głównej
                    </EmptyStateAction>
                }
            />
        );
    }

    const { schoolDetails } = access;

    return (
        <div className="space-y-6">
            <div
                data-authority-report-chrome
                className="border-border flex flex-wrap items-center justify-between gap-3 border-b pb-3 print:hidden"
            >
                <Link
                    href={schoolRoutes.dashboard.format({ schoolSlug: slug })}
                    // Like the back link in DashboardHeader, and as short.
                    className="focus-visible:focus-ring text-muted-foreground hover:text-foreground flex min-w-0 items-center gap-2 rounded-md transition-colors max-sm:min-h-11"
                >
                    <Building2 className="size-4 shrink-0" aria-hidden="true" />
                    <span className="font-heading text-foreground truncate text-sm font-bold">
                        {schoolDetails.schoolName}
                    </span>
                    {schoolDetails.city && (
                        <span className="truncate text-sm">
                            · {schoolDetails.city}
                        </span>
                    )}
                </Link>

                <SchoolSwitcher
                    memberships={navState.schools}
                    activeSchoolSlug={slug}
                />
            </div>

            {children}
        </div>
    );
};

export default SchoolAreaLayout;
