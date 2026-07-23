import { createDateColumn, createDetailsColumn } from '@/components/columns';
import { createColumn } from '@/components/static-table';
import { PermissionsSummary } from '@/components/work-permissions/PermissionsSummary';

import { schoolRoutes } from '@/lib/routes';

import type { StaffMember } from '../lib/schemas';
import { StaffStatusBadge } from './StaffStatusBadge';

// The detail link takes the school slug from the list's own route rather than
// from each row, so the row schema does not have to carry it (L26-STD-03).
export const buildStaffColumns = (schoolSlug: string) => [
    createColumn<StaffMember, string>({
        accessorKey: 'fullName',
        header: 'Imię i nazwisko',
    }),
    createColumn<StaffMember, string>({
        accessorKey: 'position',
        header: 'Rola',
    }),
    createColumn<StaffMember>({
        header: 'Status',
        cell: (row) => <StaffStatusBadge status={row.status} />,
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
