import { Users } from 'lucide-react';
import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';
import { NoticeBox } from '@/components/NoticeBox';

import { schoolRoutes } from '@/lib/routes';

import { SchoolStaffTabs } from '../_shared/components/SchoolAreaTabs';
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
    const { canManageStaff, canManageStaffPermissions, schoolDetails } =
        await getSchoolAccessOrNotFound(uuid, {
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
    const canReviewStaffRequests = canManageStaff || canManageStaffPermissions;
    const numberOfPendingStaff = canReviewStaffRequests
        ? staff.pendingRequestsCount
        : 0;

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Instruktorzy"
                description="Zespół szkoły, zgłoszenia pracowników i dostęp do szczegółów pracy instruktorów"
                icon={Users}
                iconColor="purple"
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolUuid: uuid,
                })}
                backLinkText="Wróć do centrum szkoły"
            />

            <SchoolStaffTabs
                schoolUuid={schoolDetails.uuid}
                permissions={schoolDetails.permissions}
            >
                <div className="space-y-4">
                    {canReviewStaffRequests && numberOfPendingStaff > 0 ? (
                        <NoticeBox
                            variant="warning"
                            title={`${numberOfPendingStaff} pracowników oczekuje na zatwierdzenie`}
                            description="Sprawdź listę zgłoszeń i zarządzaj dostępem do szkoły."
                            actionText="Przejdź do zgłoszeń"
                            actionHref={schoolRoutes.staffRequests.format({
                                schoolUuid: uuid,
                            })}
                        />
                    ) : null}

                    <StaffList
                        staff={staff.items}
                        totalCount={staff.totalCount}
                    />
                </div>
            </SchoolStaffTabs>
        </div>
    );
}
