import Link from 'next/link';

import { Building2 } from 'lucide-react';

import { schoolRoutes } from '@/lib/routes';

import { getSchoolMemberships } from '../lib/api';
import { SchoolSwitcher } from './components/SchoolSwitcher';
import { getSchoolAccessOrNotFound } from './lib/access';

/**
 * School context, kept on every page of the area.
 *
 * Until now the school name and the switcher existed only on the hub, so a
 * person working at two schools could stand on a student list with nothing on
 * screen saying which school it belonged to, and had to walk back to the hub to
 * change it. The bar is chrome, not content: it disappears in print, where the
 * document carries its own header.
 */
const SchoolAreaLayout = async ({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    const [{ schoolDetails }, memberships] = await Promise.all([
        getSchoolAccessOrNotFound(slug),
        getSchoolMemberships(),
    ]);

    return (
        <div className="space-y-6">
            <div
                data-authority-report-chrome
                className="border-border flex flex-wrap items-center justify-between gap-3 border-b pb-3 print:hidden"
            >
                <Link
                    href={schoolRoutes.dashboard.format({ schoolSlug: slug })}
                    className="focus-visible:focus-ring text-muted-foreground hover:text-foreground flex min-w-0 items-center gap-2 rounded-md transition-colors"
                >
                    <Building2 className="size-4 shrink-0" aria-hidden="true" />
                    <span className="font-heading text-foreground truncate text-sm font-bold">
                        {schoolDetails.schoolName}
                    </span>
                    {schoolDetails.city ? (
                        <span className="truncate text-sm">
                            · {schoolDetails.city}
                        </span>
                    ) : null}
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
