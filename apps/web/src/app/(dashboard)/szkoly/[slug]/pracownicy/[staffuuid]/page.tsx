import { notFound } from 'next/navigation';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getLicenseCategories } from '@/lib/category/api';
import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { getCurrentUser } from '@/server';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { getSchoolLessonSchedulingOptions } from '../../lib/api/school';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { StaffMemberDetails } from '../components/StaffMemberDetails';
import {
    getSchoolPermissionCatalog,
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
    const [
        staff,
        currentUser,
        schedulingOptions,
        membershipHistory,
        catalog,
        categoryOptions,
    ] = await Promise.all([
        getSchoolStaffMember(slug, staffuuid),
        getCurrentUser(),
        getSchoolLessonSchedulingOptions(slug),
        access.canManageStaffPermissions
            ? getSchoolStaffMembershipAuditHistory(slug, staffuuid)
            : Promise.resolve(null),
        // Shares the editor's gate, so a viewer who cannot edit simply gets
        // null and the card renders its read-only shape.
        getSchoolPermissionCatalog(slug),
        access.canManageStaff ? getLicenseCategories() : Promise.resolve([]),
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
                canManagePermissions={access.canManageStaffPermissions}
                canManageStaff={access.canManageStaff}
                categoryOptions={categoryOptions}
                canManageAvailability={access.canManageAvailability}
                canManageLessons={access.canManageLessons}
                canViewStudents={access.canViewStudents}
                canViewLessons={access.canViewLessons}
                schedulingOptions={schedulingOptions}
                isSelf={staff.uuid === currentUser?.uuid}
                membershipHistory={membershipHistory}
                catalog={catalog}
            />
        </div>
    );
};

export default StaffMemberDetailsPage;
