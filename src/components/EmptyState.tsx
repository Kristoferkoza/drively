import Link from 'next/link';

import { cva, type VariantProps } from 'class-variance-authority';
import { SearchX, type LucideIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';

const emptyStateVariants = cva(
    'flex w-full flex-col items-center justify-center text-center',
    {
        variants: {
            variant: {
                default:
                    'bg-background gap-4 overflow-hidden rounded-2xl border px-6 py-10',
                compact:
                    'bg-background gap-3 overflow-hidden rounded-xl border px-4 py-6',
                card: 'bg-card gap-4 overflow-hidden rounded-2xl border p-6 shadow-sm',
                inline: 'gap-3 px-2 py-4',
            },
        },
        defaultVariants: {
            variant: 'default',
        },
    },
);

const emptyStateIconVariants = cva(
    'bg-muted flex items-center justify-center rounded-2xl',
    {
        variants: {
            variant: {
                default: 'size-20',
                compact: 'size-14 rounded-xl',
                card: 'size-16',
                inline: 'size-12 rounded-xl',
            },
        },
        defaultVariants: {
            variant: 'default',
        },
    },
);

const emptyStateIconSizeVariants = cva('shrink-0', {
    variants: {
        variant: {
            default: 'size-8',
            compact: 'size-6',
            card: 'size-7',
            inline: 'size-5',
        },
    },
    defaultVariants: {
        variant: 'default',
    },
});

const emptyStateTitleVariants = cva('font-bold', {
    variants: {
        variant: {
            default: 'text-2xl',
            compact: 'text-lg',
            card: 'text-xl',
            inline: 'text-base',
        },
    },
    defaultVariants: {
        variant: 'default',
    },
});

type EmptyStateVariantProps = VariantProps<typeof emptyStateVariants>;

type BaseProps = {
    /** Main heading displayed in the empty state. */
    title: string;
    /** Optional supporting text displayed below the title. */
    description?: string;
    /** Optional visual variant used to fit the empty state into different contexts. */
    variant?: EmptyStateVariantProps['variant'];
    /** Optional additional class names for the root container. */
    className?: string;
};

type ActionBaseProps = {
    /** Label displayed inside the action button. */
    buttonText: string;
    /** Optional Lucide icon rendered inside the action button. */
    buttonIcon?: LucideIcon;
};

type ClickActionProps = ActionBaseProps & {
    /** Callback triggered when the button is clicked. */
    onButtonClick: () => void;
    /** Prevents using href together with onClick. */
    buttonHref?: never;
};

type LinkActionProps = ActionBaseProps & {
    /** URL used when the action button should behave like a link. */
    buttonHref: string;
    /** Prevents using onClick together with href. */
    onButtonClick?: never;
};

type NoActionProps = {
    buttonText?: never;
    buttonIcon?: never;
    buttonHref?: never;
    onButtonClick?: never;
};

/**
 * Props for the EmptyState component.
 *
 * Supports an optional action rendered as either:
 * - a regular button with `onButtonClick`
 * - a link button with `buttonHref`
 */
type EmptyStateProps = BaseProps &
    (ClickActionProps | LinkActionProps | NoActionProps);

/**
 * Displays a reusable empty state with an icon, title, description,
 * and an optional primary action rendered as either a button or a link.
 */
export const EmptyState = ({
    title,
    description,
    variant = 'default',
    buttonText,
    buttonIcon: Icon,
    className,
    buttonHref,
    onButtonClick,
}: EmptyStateProps) => {
    const actionButtonSize =
        variant === 'compact' || variant === 'inline' ? 'sm' : 'default';

    return (
        <div className={cn(emptyStateVariants({ variant }), className)}>
            <div className={emptyStateIconVariants({ variant })}>
                <SearchX
                    className={emptyStateIconSizeVariants({ variant })}
                    aria-hidden="true"
                />
            </div>

            <div className="space-y-2">
                <h2 className={emptyStateTitleVariants({ variant })}>
                    {title}
                </h2>

                {description && (
                    <p className="text-muted-foreground max-w-prose text-sm text-balance">
                        {description}
                    </p>
                )}
            </div>

            {onButtonClick && buttonText && (
                <Button onClick={onButtonClick} size={actionButtonSize}>
                    <span>{buttonText}</span>
                    {Icon && (
                        <Icon className="size-5 shrink-0" aria-hidden="true" />
                    )}
                </Button>
            )}

            {buttonHref && buttonText && (
                <Button asChild size={actionButtonSize}>
                    <Link href={buttonHref}>
                        <span>{buttonText}</span>
                        {Icon && (
                            <Icon
                                className="size-5 shrink-0"
                                aria-hidden="true"
                            />
                        )}
                    </Link>
                </Button>
            )}
        </div>
    );
};
