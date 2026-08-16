import { createColumn } from '@/components/static-table';
import { Badge } from '@/components/ui/badge';

import { formatNumber } from '@/lib/formatters/number';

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
    // Rendered through the shared number formatter, not as a raw Number: half
    // an hour printed itself as "0.5" here, with an English decimal point in a
    // Polish table (L26-KON-01 spells hours one way).
    createColumn<StaffWorkloadRow>({
        header: 'Dostępność (h)',
        cell: (row) => formatNumber(row.availableHours),
    }),
    createColumn<StaffWorkloadRow>({
        header: 'Zaplanowane (h)',
        cell: (row) => formatNumber(row.scheduledHours),
    }),
    createColumn<StaffWorkloadRow>({
        header: 'Wolne godziny',
        cell: (row) => formatNumber(row.freeHours),
    }),
    createColumn<StaffWorkloadRow, number>({
        accessorKey: 'queueCount',
        header: 'Kolejka kursantów',
    }),
];
