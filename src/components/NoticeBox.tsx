import Link from 'next/link';

import { cva, type VariantProps } from 'class-variance-authority';
import type { LucideIcon } from 'lucide-react';
import { AlertCircle, ChevronRight, Info } from 'lucide-react';

import { cn } from '@/lib/cn';
import { safeGet } from '@/utils/safeGet';

const noticeBoxVariants = cva('rounded-lg border p-4', {
    variants: {
        variant: {
            info: 'border-blue-600/40 bg-blue-100/50',
            warning: 'border-yellow-500/50 bg-yellow-300/10',
            alert: 'border-red-600/40 bg-red-100',
        },
    },
    defaultVariants: {
        variant: 'info',
    },
});

const noticeBoxIconVariants = cva('size-6 shrink-0', {
    variants: {
        variant: {
            info: 'text-blue-600',
            warning: 'text-yellow-700',
            alert: 'text-red-600',
        },
    },
    defaultVariants: {
        variant: 'info',
    },
});

const noticeBoxTitleVariants = cva('font-bold', {
    variants: {
        variant: {
            info: 'text-blue-600',
            warning: 'text-yellow-700',
            alert: 'text-red-600',
        },
    },
    defaultVariants: {
        variant: 'info',
    },
});

const noticeBoxActionVariants = cva(
    'inline-flex items-center text-sm font-bold underline underline-offset-4 transition-opacity hover:opacity-80',
    {
        variants: {
            variant: {
                info: 'text-blue-600',
                warning: 'text-yellow-700',
                alert: 'text-red-600',
            },
        },
        defaultVariants: {
            variant: 'info',
        },
    },
);

type NoticeBoxVariantProps = VariantProps<typeof noticeBoxVariants>;
type NoticeVariant = NonNullable<NoticeBoxVariantProps['variant']>;

interface NoticeBoxProps extends Omit<
    React.HTMLAttributes<HTMLDivElement>,
    'title'
> {
    variant?: NoticeVariant;
    title: React.ReactNode;
    description?: React.ReactNode;
    Icon?: LucideIcon;
    children?: React.ReactNode;
    actionText?: string;
    actionHref?: string;
}

const DEFAULT_ICONS: Record<NoticeVariant, LucideIcon> = {
    info: Info,
    warning: AlertCircle,
    alert: AlertCircle,
};

export const NoticeBox = ({
    variant = 'info',
    title,
    description,
    Icon,
    children,
    actionText,
    actionHref,
    className,
    ...props
}: NoticeBoxProps) => {
    const IconComp = Icon ?? safeGet(DEFAULT_ICONS, variant);
    if (!IconComp) return null;

    return (
        <div
            className={cn(noticeBoxVariants({ variant }), className)}
            {...props}
        >
            <div className="flex items-start gap-3">
                <IconComp
                    className={noticeBoxIconVariants({ variant })}
                    aria-hidden="true"
                />

                <div className="min-w-0 flex-1">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 space-y-1">
                            <h3 className={noticeBoxTitleVariants({ variant })}>
                                {title}
                            </h3>

                            {description && (
                                <p className="text-muted-foreground text-sm">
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
