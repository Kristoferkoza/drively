import Link from 'next/link';

import { Building2 } from 'lucide-react';

import { EmptyStateAction } from '@/components/EmptyState';
import { ForbiddenState } from '@/components/ForbiddenState';

import { schoolRoutes } from '@/lib/routes';

import { getSchoolMemberships } from '../lib/api';
import { SchoolSwitcher } from './components/SchoolSwitcher';
import { getSchoolAccessOrForbidden, isSchoolAreaDenied } from './lib/access';
import { describeAreaDenial } from './shared/lib/areaDenial';

/**
 * School context, kept on every page of the area.
 *
 * Until now the school name and the switcher existed only on the hub, so a
 * person working at two schools could stand on a student list with nothing on
 * screen saying which school it belonged to, and had to walk back to the hub to
 * change it. The bar is chrome, not content: it disappears in print, where the
 * document carries its own header.
 *
 * This layout wraps every page under `/szkoly/[slug]/`, so it is where a
 * no-membership slug used to become a blanket `notFound()` before any child
 * page's own `getSchoolAccessOrForbidden` call ever ran (QA-DESIGN-015). The
 * denial now renders here instead: there is no `schoolDetails` to build the
 * chrome from in this case, so children are skipped entirely rather than
 * rendered under a header that has nothing to show.
 */
const SchoolAreaLayout = async ({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    const [access, memberships] = await Promise.all([
        getSchoolAccessOrForbidden(slug),
        getSchoolMemberships(),
    ]);

    if (isSchoolAreaDenied(access)) {
        const { title, description } = describeAreaDenial(access.requirement);
        return (
            <ForbiddenState
                title={title}
                description={description}
                titleAs="h2"
                action={
                    <EmptyStateAction href="/strona-glowna">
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
                    memberships={memberships}
                    activeSchoolSlug={slug}
                />
            </div>

            {children}
        </div>
    );
};

export default SchoolAreaLayout;
