import Link from 'next/link';

import { ChevronRightIcon } from 'lucide-react';

import { createColumn } from '../static-table';
import { Button } from '../ui/button';

/**
 * Creates a details column with a link button.
 * When `getHref` returns `null`, renders nothing;
 * when omitted, renders a disabled button.
 */
export const createDetailsColumn = <T,>(
    getHref?: (row: T) => string | null,
    text: string = 'Szczegóły',
) =>
    createColumn<T>({
        cell: (row) => {
            const href = getHref?.(row);
            if (getHref && !href) return null;

            if (!href)
                return (
                    <Button size="sm" variant="outline" disabled>
                        {text}
                        <ChevronRightIcon
                            className="size-4 shrink-0 text-inherit"
                            aria-hidden="true"
                        />
                    </Button>
                );

            return (
                <Button size="sm" variant="outline" asChild>
                    <Link href={href}>
                        {text}
                        <ChevronRightIcon
                            className="size-4 shrink-0 text-inherit"
                            aria-hidden="true"
                        />
                    </Link>
                </Button>
            );
        },
        width: 'fit',
        sticky: 'right'
    });
