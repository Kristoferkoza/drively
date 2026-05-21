import { notFound } from 'next/navigation';
import { Users } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { NoticeBox } from '@/components/NoticeBox';

import { getWorkSchoolDetails } from '../lib/api';
import { StaffList } from './components/StaffList';
import { getPendingStaffRequests } from './oczekujacy/lib/api';
import { exampleStaff } from './lib/mock';

export default async function StaffPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const schoolDetails = await getWorkSchoolDetails(uuid);
    if (!schoolDetails) notFound();

    const canViewStaff =
        schoolDetails.permissions.canViewStaff ||
        schoolDetails.permissions.canManageStaff ||
        schoolDetails.permissions.canManageStaffPermissions;
    const canManageStaff =
        schoolDetails.permissions.canManageStaff ||
        schoolDetails.permissions.canManageStaffPermissions;

    if (!canViewStaff) return null;

    const pendingStaff = canManageStaff
        ? await getPendingStaffRequests(uuid)
        : [];
    const numberOfPendingStaff = pendingStaff.length;
    const staff = exampleStaff;

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Pracownicy"
                icon={Users}
                iconColor="purple"
                backLinkHref={`/szkoly/${uuid}`}
                backLinkText="Wróć do strony głównej"
            />

            {canManageStaff &&
                (numberOfPendingStaff > 0 ? (
                    <NoticeBox
                        variant="warning"
                        title={`${numberOfPendingStaff} pracowników oczekuje na zatwierdzenie`}
                        description={
                            'Sprawdź listę oczekujących pracowników i zarządzaj ich dostępem do systemu.'
                        }
                        actionText="Przejdź do zgłoszeń"
                        actionHref={`/szkoly/${uuid}/pracownicy/oczekujacy`}
                    />
                ) : (
                    <NoticeBox
                        variant="info"
                        title="Brak oczekujących zgłoszeń"
                        description="W tej chwili żaden pracownik nie czeka na zatwierdzenie."
                    />
                ))}

            <StaffList staff={staff.items} totalCount={staff.totalCount} />
        </div>
    );
}
