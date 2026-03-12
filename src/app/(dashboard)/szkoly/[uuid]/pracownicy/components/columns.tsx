import { createColumn } from '@/components/static-table';

import type { StaffMember } from '../lib/schemas';
import { createDetailsColumn } from '@/components/columns';

export const staffColumns = [
    createColumn<StaffMember, string>({
        accessorKey: 'fullName',
        header: 'Imię i nazwisko',
    }),
    createColumn<StaffMember, string>({
        accessorKey: 'fullName',
        header: 'Imię i nazwisko',
    }),
    createColumn<StaffMember, string>({
        accessorKey: 'fullName',
        header: 'Imię i nazwisko',
    }),
    createColumn<StaffMember, string>({
        accessorKey: 'fullName',
        header: 'Imię i nazwisko',
    }),
    createColumn<StaffMember, string>({
        accessorKey: 'fullName',
        header: 'Imię i nazwisko',
    }),
    createDetailsColumn<StaffMember>((row) => `szkoly/${row.schoolUuid}/pracownicy/${row.uuid}`)
];
