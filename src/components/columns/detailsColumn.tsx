import Link from 'next/link';

import { ChevronRightIcon } from 'lucide-react';

import { cn } from '@/lib/cn';

import { createColumn } from '../static-table';
import { Button } from '../ui/button';

/**
 * Creates a details column with a link button.
 * On smaller screens, the button is rendered as a compact circular icon-only button
 * to reduce horizontal space. On `sm` screens and above, it switches back
 * to the regular small button with text.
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

            const buttonClassName = cn(
                'size-9 rounded-full p-0',
                'sm:h-auto sm:w-auto sm:rounded-md sm:px-6 sm:py-2 sm:text-sm sm:has-[>svg]:px-4',
            );

            const content = (
                <>
                    <span className="hidden sm:inline">{text}</span>
                    <ChevronRightIcon
                        className="size-5 shrink-0 text-inherit sm:size-4"
                        aria-hidden="true"
                    />
                </>
            );

            if (!href) {
                return (
                    <Button
                        size="circle"
                        variant="outline"
                        disabled
                        className={buttonClassName}
                        aria-label={text}
                    >
                        {content}
                    </Button>
                );
            }

            return (
                <Button
                    size="circle"
                    variant="outline"
                    asChild
                    className={buttonClassName}
                    aria-label={text}
                >
                    <Link href={href}>{content}</Link>
                </Button>
            );
        },
        width: 'fit',
        sticky: 'right',
    });
