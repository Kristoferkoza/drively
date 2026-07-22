import { notFound } from 'next/navigation';

import { User } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { StaffMemberDetails } from '../components/StaffMemberDetails';
import { getSchoolStaffMember } from '../lib/api';

export const metadata = privatePageMetadata(
    'Szczegóły pracownika',
    'Zobacz dane, role i uprawnienia wybranego pracownika szkoły jazdy.',
);
const StaffMemberDetailsPage = async ({
    params,
}: {
    params: Promise<{ uuid: string; staffuuid: string }>;
}) => {
    const { uuid, staffuuid } = await params;

    await getSchoolAccessOrNotFound(uuid, {
        requireCapabilitiesAny: ['staff:view'],
    });
    const staff = await getSchoolStaffMember(uuid, staffuuid);
    if (!staff) notFound();

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Szczegóły pracownika"
                icon={User}
                iconColor="navy"
                backLinkHref={schoolRoutes.staff.format({ schoolUuid: uuid })}
                backLinkText="Wróć do listy pracowników"
            />

            <StaffMemberDetails staff={staff} schoolUuid={uuid} />
        </div>
    );
};

export default StaffMemberDetailsPage;
