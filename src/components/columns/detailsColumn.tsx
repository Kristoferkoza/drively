import Link from 'next/link';

import { ChevronRightIcon } from 'lucide-react';

import { createColumn } from '../static-table';
import { Button } from '../ui/button';

/**
 * Creates a details column with a link button.
 * In the desktop table it is a compact labeled button in a fit-width,
 * right-sticky column. The column is tagged `role: 'action'`, so in the
 * responsive card layout (below `md`) StaticTable renders it as a full-width
 * button in the card footer (`w-full md:w-auto`).
 *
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
