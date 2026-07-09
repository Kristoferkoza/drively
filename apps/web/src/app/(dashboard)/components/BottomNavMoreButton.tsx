import { forwardRef, type ComponentPropsWithoutRef } from 'react';

import { Ellipsis } from 'lucide-react';

import { Badge } from '@/components/ui/badge';

import { cn } from '@/lib/cn';

type BottomNavMoreButtonProps = ComponentPropsWithoutRef<'button'> & {
    isActive: boolean;
    badge?: number | null;
};

export const BottomNavMoreButton = forwardRef<
    HTMLButtonElement,
    BottomNavMoreButtonProps
>(({ isActive, badge, className, type = 'button', ...props }, ref) => (
    <button
        ref={ref}
        type={type}
        className={cn(
            'flex min-w-0 flex-col items-center gap-0.5 rounded-xl p-2 transition-all duration-200',
            isActive
                ? 'text-info-text'
                : 'text-muted-foreground hover:text-foreground',
            className,
        )}
        aria-label="Pokaż więcej widoków"
        title="Więcej"
        {...props}
    >
        <div className="relative">
            <Ellipsis
                className={cn(
                    'size-5 shrink-0 transition-transform duration-200',
                    isActive && 'scale-110',
                )}
                aria-hidden="true"
            />
            {badge ? (
                <Badge
                    variant="primary"
                    showIcon={false}
                    className="text-xxs absolute -top-2 -right-2 min-w-4 rounded-full px-1 text-center text-white"
                >
                    {badge > 99 ? '99+' : badge}
                </Badge>
            ) : null}
        </div>

        <span className="max-w-20 min-w-0 truncate text-center text-xs font-bold">
            Więcej
        </span>
    </button>
));

BottomNavMoreButton.displayName = 'BottomNavMoreButton';
