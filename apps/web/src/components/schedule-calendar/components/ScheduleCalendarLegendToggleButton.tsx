'use client';

import { XIcon } from 'lucide-react';

import { cn } from '@/lib/cn';

import { getScheduleCalendarLegendDotClassName } from '../styles';

interface ScheduleCalendarLegendToggleButtonProps {
    type: string;
    label: string;
    isHidden: boolean;
    onToggle: (type: string) => void;
}

/**
 * Button-based legend toggle.
 *
 * Toggling updates the shared calendar's in-memory legend filter (kept in the
 * URL via shallow routing), so hiding or showing a type re-filters the already
 * loaded events instead of re-fetching the week from the server.
 */
export const ScheduleCalendarLegendToggleButton = ({
    type,
    label,
    isHidden,
    onToggle,
}: ScheduleCalendarLegendToggleButtonProps) => (
    <button
        type="button"
        aria-pressed={!isHidden}
        aria-label={isHidden ? `Pokaż: ${label}` : `Ukryj: ${label}`}
        title={isHidden ? `Pokaż: ${label}` : `Ukryj: ${label}`}
        className={cn(
            'hover:bg-muted/70 focus-visible:focus-ring inline-flex items-center gap-2 rounded-md border px-2 py-1 font-bold transition hover:border-blue-600/40',
            // No opacity on the hidden state: it sat on top of an already muted
            // foreground and took the label under AA. The state is carried by
            // the strikethrough, the greyed dot and the cross, so the colour
            // does not also have to whisper it (L26-DOST-01).
            isHidden
                ? 'bg-muted/40 text-muted-foreground border-border'
                : 'bg-card text-foreground border-border',
        )}
        onClick={() => onToggle(type)}
    >
        <span
            className={cn(
                'size-3 rounded-md transition',
                getScheduleCalendarLegendDotClassName(type),
                isHidden && 'opacity-50 grayscale',
            )}
            aria-hidden="true"
        />
        <span className={cn('truncate', isHidden && 'line-through')}>
            {label}
        </span>
        {/* A hidden type is an active filter, so it reads as a chip that can be
            cleared with the cross (design mockup 02-kalendarz). */}
        {isHidden ? (
            <XIcon className="size-3 shrink-0" aria-hidden="true" />
        ) : null}
    </button>
);
