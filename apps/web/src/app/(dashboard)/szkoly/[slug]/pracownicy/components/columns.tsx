import { createDateColumn, createDetailsColumn } from '@/components/columns';
import { createColumn } from '@/components/static-table';
import { Badge } from '@/components/ui/badge';
import { PermissionsSummary } from '@/components/work-permissions/PermissionsSummary';

import { schoolRoutes } from '@/lib/routes';
import { getStaffStatusLabel, getStaffStatusVariant } from '@/lib/status/staff';
import { DATA_SCOPE_LABELS } from '@/lib/work-permissions';

import type { StaffMember } from '../lib/schemas';

// The detail link takes the school slug from the list's own route rather than
// from each row, so the row schema does not have to carry it (L26-STD-03).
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
        cell: (row) => (
            <Badge variant={getStaffStatusVariant(row.status)}>
                {getStaffStatusLabel(row.status)}
            </Badge>
        ),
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
