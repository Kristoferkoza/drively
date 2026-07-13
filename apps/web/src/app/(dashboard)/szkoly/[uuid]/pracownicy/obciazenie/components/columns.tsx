import { createColumn } from '@/components/static-table';
import { Badge } from '@/components/ui/badge';

import type { StaffWorkloadRow } from '../../lib/schemas';

export const staffWorkloadColumns = [
    createColumn<StaffWorkloadRow, string>({
        accessorKey: 'fullName',
        header: 'Instruktor',
        role: 'title',
    }),
    createColumn<StaffWorkloadRow>({
        header: 'Kategorie',
        role: 'meta',
        cell: (row) =>
            row.categories.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                    {row.categories.map((category) => (
                        <Badge
                            key={category}
                            variant="pending"
                            showIcon={false}
                        >
                            {category}
                        </Badge>
                    ))}
                </div>
            ) : (
                <span className="text-muted-foreground">Brak</span>
            ),
    }),
    createColumn<StaffWorkloadRow, number>({
        accessorKey: 'availableHours',
        header: 'Dostępność (h)',
    }),
    createColumn<StaffWorkloadRow, number>({
        accessorKey: 'scheduledHours',
        header: 'Zaplanowane (h)',
    }),
    createColumn<StaffWorkloadRow, number>({
        accessorKey: 'freeHours',
        header: 'Wolne godziny',
    }),
    createColumn<StaffWorkloadRow, number>({
        accessorKey: 'queueCount',
        header: 'Kolejka kursantów',
    }),
];
