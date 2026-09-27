import { createDateColumn, createDetailsColumn } from '@/components/columns';
import { createColumn } from '@/components/static-table';
import { Badge } from '@/components/ui/badge';
import { PermissionsSummary } from '@/components/work-permissions/PermissionsSummary';

import { schoolRoutes } from '@/lib/routes';
import { DATA_SCOPE_LABELS } from '@/lib/work-permissions';

import { getMembershipStatusPresentation } from '../lib/membership-status';
import type { StaffMember } from '../lib/schemas';

// The detail link takes the school slug from the list's own route rather than
// from each row, so the row schema does not have to carry it.
export const buildStaffColumns = (schoolSlug: string) => [
    createColumn<StaffMember, string>({
        accessorKey: 'fullName',
        header: 'Imię i nazwisko',
    }),
    createColumn<StaffMember>({
        header: 'Zakres danych',
        cell: (row) => DATA_SCOPE_LABELS[row.dataScope],
    }),
    createColumn<StaffMember>({
        header: 'Status',
        // The same word and tone the membership card shows for this value.
        cell: (row) => {
            const status = getMembershipStatusPresentation(
                row.membershipStatus,
            );
            return <Badge variant={status.variant}>{status.label}</Badge>;
        },
    }),
    createColumn<StaffMember>({
        header: 'Uprawnienia',
        cell: (row) => <PermissionsSummary permissions={row.permissions} />,
    }),
    createDateColumn<StaffMember>('joinDate', 'Dołączył', 'monthYear'),
    createDetailsColumn<StaffMember>((row) =>
        schoolRoutes.staffMember.format({
            schoolSlug,
            staffUuid: row.uuid,
        }),
    ),
];
