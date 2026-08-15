import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';
import { toSchoolPolicy } from '@/lib/work-permissions';

import { getSchoolAccessOrForbidden, isSchoolAreaDenied } from '../lib/access';
import { SchoolAreaForbidden } from '../shared/components/SchoolAreaForbidden';
import { SchoolQualityTabs } from '../shared/components/SchoolAreaTabs';

/**
 * Both tabs answer to the same capability, so the gate belongs here rather than
 * twice below it. The header and the tabs stay mounted while a tab loads.
 */
const ReviewsLayout = async ({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['reviews:view'],
    });

    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Opinie i jakość"
                description="Opinie kursantów, sprawy do obsługi i zdawalność szkoły"
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolSlug: slug,
                })}
                backLinkText="Wróć do centrum szkoły"
            />

            <SchoolQualityTabs
                schoolSlug={slug}
                policy={toSchoolPolicy(access.schoolDetails)}
            >
                {children}
            </SchoolQualityTabs>
        </div>
    );
};

export default ReviewsLayout;
