import Link from 'next/link';

import { SearchX, type LucideIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';

/**
 * Base props shared by all EmptyState variants.
 */
type BaseProps = {
    /** Main heading displayed in the empty state. */
    title: string;
    /** Optional supporting text displayed below the title. */
    description?: string;
    /** Label displayed inside the action button. */
    buttonText: string;
    /** Optional Lucide icon rendered inside the action button. */
    buttonIcon?: LucideIcon;
    /** Optional additional class names for the root container. */
    className?: string;
};

/**
 * Props for rendering the empty state with a clickable button action.
 */
type ClickActionProps = {
    /** Callback triggered when the button is clicked. */
    onButtonClick: () => void;
    /** Prevents using href together with onClick. */
    buttonHref?: never;
};

/**
 * Props for rendering the empty state with a link button action.
 */
type LinkActionProps = {
    /** URL used when the action button should behave like a link. */
    buttonHref: string;
    /** Prevents using onClick together with href. */
    onButtonClick?: never;
};

/**
 * Props for the EmptyState component.
 *
 * Supports exactly one action type:
 * - a regular button with `onButtonClick`
 * - a link button with `buttonHref`
 */
type EmptyStateProps = BaseProps & (ClickActionProps | LinkActionProps);

/**
 * Displays a reusable empty state with an icon, title, description,
 * and a single primary action rendered as either a button or a link.
 */
export const EmptyState = ({
    title,
    description,
    buttonText,
    buttonIcon: Icon,
    className,
    buttonHref,
    onButtonClick,
}: EmptyStateProps) => (
    <div
        className={cn(
            'bg-background flex w-full flex-col items-center justify-center gap-4 overflow-hidden rounded-2xl border px-6 py-10 text-center',
            className,
        )}
    >
        <div className="bg-muted flex size-20 items-center justify-center rounded-2xl">
            <SearchX className="size-8 shrink-0" aria-hidden="true" />
        </div>

        <div className="mb-2 space-y-2">
            <h2 className="text-2xl font-bold">{title}</h2>

            {description && (
                <p className="text-muted-foreground max-w-prose text-sm text-balance">
                    {description}
                </p>
            )}
        </div>

        {onButtonClick ? (
            <Button onClick={onButtonClick}>
                <span>{buttonText}</span>
                {Icon && <Icon className="size-4" aria-hidden="true" />}
            </Button>
        ) : (
            <Button asChild>
                <Link href={buttonHref}>
                    <span>{buttonText}</span>
                    {Icon && <Icon className="size-4" aria-hidden="true" />}
                </Link>
            </Button>
        )}
    </div>
);
