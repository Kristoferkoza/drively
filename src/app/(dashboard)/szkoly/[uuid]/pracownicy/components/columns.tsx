import { createDateColumn, createDetailsColumn } from '@/components/columns';
import { createColumn } from '@/components/static-table';
import { PermissionsSummary } from '@/components/work-permissions/PermissionsSummary';

import type { StaffMember } from '../lib/schemas';
import { PresenceBadge } from './PresenceBadge';

export const staffColumns = [
    createColumn<StaffMember, string>({
        accessorKey: 'fullName',
        header: 'Imię i nazwisko',
    }),
    createColumn<StaffMember>({
        header: 'Obecność',
        cell: (row) => <PresenceBadge isPresent={row.isPresent} />,
    }),
    createColumn<StaffMember>({
        header: 'Uprawnienia',
        cell: (row) => <PermissionsSummary permissions={row.permissions} />,
    }),
    createDateColumn<StaffMember>('joinDate', 'Dołączył', 'monthYear'),
    createDetailsColumn<StaffMember>(
        (row) => `/szkoly/${row.schoolUuid}/pracownicy/${row.uuid}`,
    ),
];
