import { Users } from 'lucide-react';
import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';
import { NoticeBox } from '@/components/NoticeBox';

import { schoolRoutes } from '@/lib/routes';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { StaffList } from './components/StaffList';
import { getSchoolStaff } from './lib/api';
import { loadStaffListSearchParams } from './lib/searchParams';

export default async function StaffPage({
    params,
    searchParams,
}: {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<SearchParams>;
}) {
    const { uuid } = await params;
    const { szukaj, rola, sortowanie, status, dostep, limit, offset } =
        await loadStaffListSearchParams(searchParams);
    const { canManageStaff } = await getSchoolAccessOrNotFound(uuid, {
        requireGroupsAny: ['staffView'],
    });

    const staff = await getSchoolStaff(uuid, {
        search: szukaj,
        role: rola,
        sortBy: sortowanie,
        status,
        access: dostep,
        limit,
        offset,
    });
    const numberOfPendingStaff = canManageStaff
        ? staff.pendingRequestsCount
        : 0;

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Pracownicy"
                icon={Users}
                iconColor="purple"
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolUuid: uuid,
                })}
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
                        actionHref={schoolRoutes.staffRequests.format({
                            schoolUuid: uuid,
                        })}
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
