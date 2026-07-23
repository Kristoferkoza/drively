import { notFound } from 'next/navigation';

import { User } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { getCurrentUser } from '@/server';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { getSchoolBranches } from '../../szkola/lib/branches/api';
import { StaffMemberDetails } from '../components/StaffMemberDetails';
import { getSchoolStaffMember } from '../lib/api';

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

    const access = await getSchoolAccessOrNotFound(slug, {
        requireCapabilitiesAny: ['staff:view'],
    });
    const [staff, currentUser, branches] = await Promise.all([
        getSchoolStaffMember(slug, staffuuid),
        getCurrentUser(),
        getSchoolBranches(slug),
    ]);
    if (!staff) notFound();

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Szczegóły pracownika"
                icon={User}
                iconColor="navy"
                backLinkHref={schoolRoutes.staff.format({ schoolSlug: slug })}
                backLinkText="Wróć do listy pracowników"
            />

            <StaffMemberDetails
                staff={staff}
                schoolSlug={slug}
                branches={branches}
                canManagePermissions={access.canManageStaffPermissions}
                isSelf={staff.uuid === currentUser?.uuid}
            />
        </div>
    );
};

export default StaffMemberDetailsPage;
