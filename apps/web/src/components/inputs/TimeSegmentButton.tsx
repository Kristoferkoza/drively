import type { ComponentPropsWithoutRef } from 'react';

import { ChevronDown, ChevronUp } from 'lucide-react';

import { cn } from '@/lib/cn';

type TimeSegmentButtonPlacement = 'top' | 'bottom';

interface TimeSegmentButtonProps {
    ariaLabel: string;
    placement: TimeSegmentButtonPlacement;
    disabled?: boolean;
    onClick: ComponentPropsWithoutRef<'button'>['onClick'];
}

export const TimeSegmentButton = ({
    ariaLabel,
    placement,
    disabled,
    onClick,
}: TimeSegmentButtonProps) => {
    const Icon = placement === 'top' ? ChevronUp : ChevronDown;

    return (
        <button
            type="button"
            aria-label={ariaLabel}
            disabled={disabled}
            onClick={onClick}
            className={cn(
                'flex items-center justify-center rounded-md px-3 transition-colors outline-none',
                'text-muted-foreground hover:bg-muted focus-visible:ring-ring/50 focus-visible:ring-2',
                'disabled:pointer-events-none disabled:opacity-50',
                placement === 'top' ? 'pt-2 pb-1' : 'pt-1 pb-2',
            )}
        >
            <Icon className="size-5" aria-hidden="true" />
        </button>
    );
};
