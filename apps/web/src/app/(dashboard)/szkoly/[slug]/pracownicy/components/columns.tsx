import { createDateColumn, createDetailsColumn } from '@/components/columns';
import { createColumn } from '@/components/static-table';
import { PermissionsSummary } from '@/components/work-permissions/PermissionsSummary';

import { schoolRoutes } from '@/lib/routes';

import type { StaffMember } from '../lib/schemas';
import { StaffStatusBadge } from './StaffStatusBadge';

export const staffColumns = [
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
            schoolSlug: row.schoolSlug,
            staffUuid: row.uuid,
        }),
    ),
];
