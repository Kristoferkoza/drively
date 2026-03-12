import { createColumn } from '@/components/static-table';

import type { StaffMember } from '../lib/schemas';

export const staffColumns = [
    createColumn<StaffMember, string>({
        accessorKey: 'fullName',
        header: 'Imię i nazwisko',
    }),
];
