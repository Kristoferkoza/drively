import Link from 'next/link';

import { ChevronRightIcon } from 'lucide-react';

import { createColumn } from '../static-table';
import { Button } from '../ui/button';

// Tagged `role: 'action'`, so below `md` it becomes a footer button in the
// card. A null `getHref` renders nothing; omitting it renders a disabled button.
export const createDetailsColumn = <T,>(
    getHref?: (row: T) => string | null,
    text: string = 'Szczegóły',
) =>
    createColumn<T>({
        cell: (row) => {
            const href = getHref?.(row);
            if (getHref && !href) return null;

            const content = (
                <>
                    <span>{text}</span>
                    <ChevronRightIcon
                        className="size-4 shrink-0 text-inherit"
                        aria-hidden="true"
                    />
                </>
            );

            if (!href) {
                return (
                    <Button
                        size="sm"
                        variant="outline"
                        disabled
                        className="w-full md:w-auto"
                        aria-label={text}
                    >
                        {content}
                    </Button>
                );
            }

            return (
                <Button
                    size="sm"
                    variant="outline"
                    asChild
                    className="w-full md:w-auto"
                    aria-label={text}
                >
                    <Link href={href}>{content}</Link>
                </Button>
            );
        },
        width: 'fit',
        sticky: 'right',
        role: 'action',
    });
