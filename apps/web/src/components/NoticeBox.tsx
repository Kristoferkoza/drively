import type * as React from 'react';
import Link from 'next/link';

import type { LucideIcon } from 'lucide-react';
import { AlertCircle, ChevronRight, Info } from 'lucide-react';

import { Heading } from '@/components/Heading';

import { cn } from '@/lib/cn';
import { safeGet } from '@/utils/safe-get';

type NoticeVariant = 'info' | 'warning';
type NoticeSize = 'sm' | 'default';

interface NoticeTone {
    box: string;
    /** Title, description, link and icon all take the variant's colour. */
    text: string;
    icon: (className: string) => React.ReactNode;
}

const NOTICE_TONES = {
    info: {
        box: 'border-blue-600/40 bg-blue-600/10',
        text: 'text-info-text',
        icon: (className) => <Info className={className} aria-hidden="true" />,
    },
    warning: {
        box: 'border-yellow-500/50 bg-yellow-500/12',
        text: 'text-warning-text',
        icon: (className) => (
            <AlertCircle className={className} aria-hidden="true" />
        ),
    },
} as const satisfies Record<NoticeVariant, NoticeTone>;

const NOTICE_SIZES = {
    sm: { box: 'p-3', icon: 'size-5', text: 'text-xs' },
    default: { box: 'p-4', icon: 'size-6', text: 'text-sm' },
} as const satisfies Record<
    NoticeSize,
    { box: string; icon: string; text: string }
>;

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
    const tone = safeGet(NOTICE_TONES, variant) ?? NOTICE_TONES.info;
    const scale = safeGet(NOTICE_SIZES, size) ?? NOTICE_SIZES.default;
    const iconClassName = cn('shrink-0', tone.text, scale.icon);

    return (
        <div
            className={cn('rounded-lg border', tone.box, scale.box, className)}
            {...props}
        >
            <div className="flex items-start gap-3">
                {Icon ? (
                    <Icon className={iconClassName} aria-hidden="true" />
                ) : (
                    tone.icon(iconClassName)
                )}

                <div className="min-w-0 flex-1">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 space-y-1">
                            <Heading level={3} size="sm" className={tone.text}>
                                {title}
                            </Heading>

                            {description && (
                                // --muted-foreground fails WCAG AA (4.19:1) on dark warning, so the description takes the variant colour.
                                <p className={cn(tone.text, scale.text)}>
                                    {description}
                                </p>
                            )}
                        </div>

                        {actionHref && actionText && (
                            <div className="shrink-0 sm:pl-4">
                                <Link
                                    href={actionHref}
                                    className={cn(
                                        // A thumb's height on a phone, where the link sits on its own row.
                                        'inline-flex items-center font-bold underline underline-offset-4 transition-opacity hover:opacity-80 max-sm:min-h-11',
                                        tone.text,
                                        scale.text,
                                    )}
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
