import type { ExtractKeys } from '@/types/helpers';

import { createColumn } from '../static-table';
import { DateTime, type DateTimeFormat } from '../time/DateTime';

export const createDateColumn = <T,>(
    accessor: ExtractKeys<T, Date | null> | ((row: T) => Date | null),
    header: string,
    format: Exclude<DateTimeFormat, 'custom'> = 'date',
    className?: string,
) => {
    const cell = (_: T, date: Date | null) => {
        return (
            <div className={className}>
                {date ? <DateTime date={date} format={format} /> : '-'}
            </div>
        );
    };

    return typeof accessor === 'function'
        ? createColumn<T, Date | null>({ accessorFn: accessor, header, cell })
        : createColumn<T, Date | null>({ accessorKey: accessor, header, cell });
};
