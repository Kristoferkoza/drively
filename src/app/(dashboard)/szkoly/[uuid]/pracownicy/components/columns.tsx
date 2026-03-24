import { createDateColumn, createDetailsColumn } from '@/components/columns';
import { createColumn } from '@/components/static-table';
import { PermissionsSummary } from '@/components/work-permissions/PermissionsSummary';

import type { StaffMember } from '../lib/schemas';

export const staffColumns = [
    createColumn<StaffMember, string>({
        accessorKey: 'fullName',
        header: 'Imię i nazwisko',
    }),
    createColumn<StaffMember>({
        header: 'Uprawnienia',
        cell: (row) => <PermissionsSummary permissions={row.permissions} />,
    }),
    createDateColumn<StaffMember>('joinDate', 'Data dołączenia'),
    createDetailsColumn<StaffMember>(
        (row) => `/szkoly/${row.schoolUuid}/pracownicy/${row.uuid}`,
    ),
];
