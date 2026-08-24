import { notFound } from 'next/navigation';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { getCurrentUser } from '@/server';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { getSchoolLessonSchedulingOptions } from '../../lib/api';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { getSchoolBranches } from '../../szkola/lib/branches/api';
import { StaffMemberDetails } from '../components/StaffMemberDetails';
import {
    getSchoolStaffMember,
    getSchoolStaffMembershipAuditHistory,
} from '../lib/api';

export const metadata = privatePageMetadata(
    'Szczegóły pracownika',
    'Zobacz dane, role i uprawnienia wybranego pracownika szkoły jazdy.',
);
const StaffMemberDetailsPage = async ({
    params,
}: {
    params: Promise<{ slug: string; staffuuid: string }>;
}) => {
    const { slug, staffuuid } = await params;

    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['staff:view'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }
    const [staff, currentUser, branches, schedulingOptions, membershipHistory] =
        await Promise.all([
            getSchoolStaffMember(slug, staffuuid),
            getCurrentUser(),
            getSchoolBranches(slug),
            getSchoolLessonSchedulingOptions(slug),
            access.canManageStaffPermissions
                ? getSchoolStaffMembershipAuditHistory(slug, staffuuid)
                : Promise.resolve(null),
        ]);
    if (!staff) notFound();

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Szczegóły pracownika"
                backLinkHref={schoolRoutes.staff.format({ schoolSlug: slug })}
                backLinkText="Wróć do listy pracowników"
            />

            <StaffMemberDetails
                staff={staff}
                schoolSlug={slug}
                branches={branches}
                canManagePermissions={access.canManageStaffPermissions}
                canManageAvailability={access.canManageAvailability}
                schedulingOptions={schedulingOptions}
                isSelf={staff.uuid === currentUser?.uuid}
                membershipHistory={membershipHistory}
            />
        </div>
    );
};

export default StaffMemberDetailsPage;
