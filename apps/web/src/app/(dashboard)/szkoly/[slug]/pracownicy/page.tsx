import type { SearchParams } from 'nuqs/server';

import { NoticeBox } from '@/components/NoticeBox';

import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { formatCountPl, pluralizePl } from '@/utils/pluralize-pl';

import { getSchoolAccessOrForbidden, isSchoolAreaDenied } from '../lib/access';
import { SchoolAreaForbidden } from '../shared/components/SchoolAreaForbidden';
import { StaffAreaShell } from './components/StaffAreaShell';
import { StaffInviteDialog } from './components/StaffInviteDialog';
import { StaffList } from './components/StaffList';
import { getSchoolStaff } from './lib/api';
import { loadStaffListSearchParams } from './lib/searchParams';

export const metadata = privatePageMetadata(
    'Pracownicy szkoły',
    'Zarządzaj zespołem szkoły jazdy: uprawnieniami, zakresem danych i instruktorami.',
);
const StaffPage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ slug: string }>;
    searchParams: Promise<SearchParams>;
}) => {
    const { slug } = await params;
    const { szukaj, zakres, sortowanie, status, dostep, limit, offset } =
        await loadStaffListSearchParams(searchParams);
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
    const { canManageStaff, canManageStaffPermissions, schoolDetails } = access;

    const staff = await getSchoolStaff(slug, {
        search: szukaj,
        scope: zakres,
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
        <StaffAreaShell
            schoolDetails={schoolDetails}
            actions={
                canManageStaff && (
                    <StaffInviteDialog joinCode={schoolDetails.joinCode} />
                )
            }
        >
            <div className="space-y-4">
                {canReviewStaffRequests && numberOfPendingStaff > 0 && (
                    <NoticeBox
                        variant="warning"
                        title={`${formatCountPl(numberOfPendingStaff, {
                            one: 'pracownik',
                            few: 'pracownicy',
                            many: 'pracowników',
                        })} ${pluralizePl(numberOfPendingStaff, {
                            one: 'oczekuje',
                            few: 'oczekują',
                            many: 'oczekuje',
                        })} na zatwierdzenie`}
                        description="Sprawdź listę zgłoszeń i zarządzaj dostępem do szkoły."
                        actionText="Przejdź do zgłoszeń"
                        actionHref={schoolRoutes.staffRequests.format({
                            schoolSlug: slug,
                        })}
                    />
                )}

                <StaffList
                    staff={staff.items}
                    totalCount={staff.totalCount}
                    schoolSlug={slug}
                    // Sorting is not on this list: it reorders rows, it never
                    // removes one, so an empty list can never be its fault.
                    filtered={Boolean(szukaj || zakres || status || dostep)}
                />
            </div>
        </StaffAreaShell>
    );
};

export default StaffPage;
