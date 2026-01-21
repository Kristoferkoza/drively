import { cva, type VariantProps } from 'class-variance-authority';
import type { LucideIcon } from 'lucide-react';
import { AlertCircle, Info } from 'lucide-react';

import { cn } from '@/lib/cn';
import { safeGet } from '@/utils/safeGet';

const noticeBoxVariants = cva('flex items-start gap-3 rounded-lg border p-4', {
    variants: {
        variant: {
            info: 'border-blue-600/40 bg-blue-100',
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
            warning: 'text-yellow-500',
            alert: 'text-red-600',
        },
    },
    defaultVariants: {
        variant: 'info',
    },
});

type NoticeBoxVariantProps = VariantProps<typeof noticeBoxVariants>;
type NoticeVariant = NonNullable<NoticeBoxVariantProps['variant']>;

interface NoticeBoxProps extends React.HTMLAttributes<HTMLDivElement> {
    variant?: NoticeVariant;
    title: string;
    description?: string;
    Icon?: LucideIcon;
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
            <IconComp
                className={noticeBoxIconVariants({ variant })}
                aria-hidden="true"
            />

            <div className="space-y-1">
                <p className="font-bold text-gray-950">{title}</p>
                {description ? (
                    <p className="text-muted-foreground text-sm">
                        {description}
                    </p>
                ) : null}
            </div>
        </div>
    );
};
