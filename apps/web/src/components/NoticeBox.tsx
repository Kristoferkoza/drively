import * as React from 'react';
import Link from 'next/link';

import { cva, type VariantProps } from 'class-variance-authority';
import type { LucideIcon } from 'lucide-react';
import { AlertCircle, ChevronRight, Info } from 'lucide-react';

import { cn } from '@/lib/cn';

const noticeBoxVariants = cva('rounded-lg border', {
    variants: {
        variant: {
            info: 'border-blue-600/40 bg-blue-600/10',
            warning: 'border-yellow-500/50 bg-yellow-500/12',
            alert: 'border-red-600/40 bg-red-600/10',
        },
        size: {
            sm: 'p-3',
            default: 'p-4',
            lg: 'p-5',
        },
    },
    defaultVariants: {
        variant: 'info',
        size: 'default',
    },
});

const noticeBoxIconVariants = cva('shrink-0', {
    variants: {
        variant: {
            info: 'text-info-text',
            warning: 'text-warning-text',
            alert: 'text-danger-text',
        },
        size: {
            sm: 'size-5',
            default: 'size-6',
            lg: 'size-7',
        },
    },
    defaultVariants: {
        variant: 'info',
        size: 'default',
    },
});

const noticeBoxTitleVariants = cva('font-bold', {
    variants: {
        variant: {
            info: 'text-info-text',
            warning: 'text-warning-text',
            alert: 'text-danger-text',
        },
        size: {
            sm: 'text-sm',
            default: 'text-base',
            lg: 'text-lg',
        },
    },
    defaultVariants: {
        variant: 'info',
        size: 'default',
    },
});

// QA-DESIGN-037: `--muted-foreground` is tuned against the surface
// background, not the variant's own tint, so it fails WCAG AA (4.19:1) on the
// dark warning tint even though the same tint passes for the title right
// above it. The description takes the title's own color set instead.
const noticeBoxDescriptionVariants = cva('', {
    variants: {
        variant: {
            info: 'text-info-text',
            warning: 'text-warning-text',
            alert: 'text-danger-text',
        },
        size: {
            sm: 'text-xs',
            default: 'text-sm',
            lg: 'text-sm',
        },
    },
    defaultVariants: {
        variant: 'info',
        size: 'default',
    },
});

const noticeBoxActionVariants = cva(
    'inline-flex items-center font-bold underline underline-offset-4 transition-opacity hover:opacity-80',
    {
        variants: {
            variant: {
                info: 'text-info-text',
                warning: 'text-warning-text',
                alert: 'text-danger-text',
            },
            size: {
                sm: 'text-xs',
                default: 'text-sm',
                lg: 'text-sm',
            },
        },
        defaultVariants: {
            variant: 'info',
            size: 'default',
        },
    },
);

type NoticeBoxVariantProps = VariantProps<typeof noticeBoxVariants>;
type NoticeVariant = NonNullable<NoticeBoxVariantProps['variant']>;
type NoticeSize = NonNullable<NoticeBoxVariantProps['size']>;

interface NoticeBoxProps extends Omit<
    React.HTMLAttributes<HTMLDivElement>,
    'title'
> {
    variant?: NoticeVariant;
    size?: NoticeSize;
    title: React.ReactNode;
    description?: React.ReactNode;
    Icon?: LucideIcon;
    children?: React.ReactNode;
    actionText?: string;
    actionHref?: string;
}

const DefaultNoticeIcon = ({
    variant,
    className,
}: {
    variant: NoticeVariant;
    className?: string;
}) => {
    if (variant === 'info') {
        return <Info className={className} aria-hidden="true" />;
    }

    return <AlertCircle className={className} aria-hidden="true" />;
};

const NoticeIcon = ({
    Icon,
    variant,
    className,
}: {
    Icon?: LucideIcon;
    variant: NoticeVariant;
    className?: string;
}) => {
    if (Icon) {
        return React.createElement(Icon, {
            className,
            'aria-hidden': 'true',
        });
    }

    return <DefaultNoticeIcon variant={variant} className={className} />;
};

export const NoticeBox = ({
    variant = 'info',
    size = 'default',
    title,
    description,
    Icon,
    children,
    actionText,
    actionHref,
    className,
    ...props
}: NoticeBoxProps) => {
    return (
        <div
            // The alert variant says something went wrong, which a screen
            // reader has to hear when it appears, exactly as `ErrorBox` does.
            role={variant === 'alert' ? 'alert' : undefined}
            className={cn(noticeBoxVariants({ variant, size }), className)}
            {...props}
        >
            <div className="flex items-start gap-3">
                <NoticeIcon
                    Icon={Icon}
                    variant={variant}
                    className={noticeBoxIconVariants({ variant, size })}
                />

                <div className="min-w-0 flex-1">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 space-y-1">
                            <h3
                                className={noticeBoxTitleVariants({
                                    variant,
                                    size,
                                })}
                            >
                                {title}
                            </h3>

                            {description && (
                                <p
                                    className={noticeBoxDescriptionVariants({
                                        variant,
                                        size,
                                    })}
                                >
                                    {description}
                                </p>
                            )}
                        </div>

                        {actionHref && actionText && (
                            <div className="shrink-0 sm:pl-4">
                                <Link
                                    href={actionHref}
                                    className={noticeBoxActionVariants({
                                        variant,
                                        size,
                                    })}
                                >
                                    {actionText}
                                    <ChevronRight
                                        className="size-5 shrink-0"
                                        aria-hidden="true"
                                    />
                                </Link>
                            </div>
                        )}
                    </div>

                    {children && <div className="mt-3">{children}</div>}
                </div>
            </div>
        </div>
    );
};
