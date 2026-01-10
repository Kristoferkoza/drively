import { cn } from '@/lib/cn';

interface IconTextProps extends React.HTMLAttributes<HTMLDivElement> {
    icon?: React.ComponentType<{ className?: string }>;
    iconClassName?: string;
    align?: 'center' | 'start';
    children: React.ReactNode;
}

export const IconText = ({
    icon: Icon,
    iconClassName,
    align = 'center',
    children,
    className,
    ...props
}: IconTextProps) => (
    <div
        className={cn(
            'flex gap-2',
            align === 'center' && 'items-center',
            className,
        )}
        {...props}
    >
        {Icon ? (
            <Icon
                className={cn('size-5 shrink-0 text-gray-500', iconClassName)}
                aria-hidden="true"
            />
        ) : (
            <span
                className={cn('size-5 shrink-0', iconClassName)}
                aria-hidden="true"
            />
        )}

        {children}
    </div>
);
