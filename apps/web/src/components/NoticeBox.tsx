import * as React from 'react';
import Link from 'next/link';

import { cva, type VariantProps } from 'class-variance-authority';
import type { LucideIcon } from 'lucide-react';
import { AlertCircle, ChevronRight, Info } from 'lucide-react';

import { Heading } from '@/components/Heading';

import { cn } from '@/lib/cn';
import { safeGet } from '@/utils/safe-get';

const noticeBoxVariants = cva('rounded-lg border', {
    variants: {
        variant: {
            info: 'border-blue-600/40 bg-blue-600/10',
            warning: 'border-yellow-500/50 bg-yellow-500/12',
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

const noticeBoxTitleVariants = cva('', {
    variants: {
        variant: {
            info: 'text-info-text',
            warning: 'text-warning-text',
        },
    },
    defaultVariants: {
        variant: 'info',
    },
});

// `--muted-foreground` is tuned against the surface, not the variant tint, so it
// fails WCAG AA (4.19:1) on dark warning; the description reuses the title color.
const noticeBoxDescriptionVariants = cva('', {
    variants: {
        variant: {
            info: 'text-info-text',
            warning: 'text-warning-text',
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
    // A thumb's height on a phone. The link sits on its own row at that width,
    // with the box's padding under it, so the height it takes is its own.
    'inline-flex items-center font-bold underline underline-offset-4 transition-opacity hover:opacity-80 max-sm:min-h-11',
    {
        variants: {
            variant: {
                info: 'text-info-text',
                warning: 'text-warning-text',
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

const NOTICE_TITLE_SIZE: Record<NoticeSize, 'sm' | 'md'> = {
    sm: 'sm',
    default: 'sm',
    lg: 'md',
};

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
                            <Heading
                                level={3}
                                size={safeGet(NOTICE_TITLE_SIZE, size)}
                                className={noticeBoxTitleVariants({ variant })}
                            >
                                {title}
                            </Heading>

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
