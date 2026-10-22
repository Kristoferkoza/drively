'use client';

import { XIcon } from 'lucide-react';

import { cn } from '@/lib/cn';

import { getScheduleCalendarLegendDotClassName } from '../styles';
import type { ScheduleCalendarEventTone } from '../types';

interface ScheduleCalendarLegendToggleButtonProps {
    type: string;
    label: string;
    tone?: ScheduleCalendarEventTone;
    isHidden: boolean;
    onToggle: (type: string) => void;
}

/** Toggling re-filters the loaded events in memory (URL via shallow routing), never a refetch. */
export const ScheduleCalendarLegendToggleButton = ({
    type,
    label,
    tone,
    isHidden,
    onToggle,
}: ScheduleCalendarLegendToggleButtonProps) => (
    <button
        type="button"
        aria-pressed={!isHidden}
        aria-label={isHidden ? `Pokaż: ${label}` : `Ukryj: ${label}`}
        title={isHidden ? `Pokaż: ${label}` : `Ukryj: ${label}`}
        className={cn(
            // 44 px tall on a phone and the drawn height on a desktop. Growing
            // the tap area with a pseudo-element instead would overlap the chip
            // on the row above, which turns a small target into a wrong one.
            'hover:bg-muted/70 focus-visible:focus-ring inline-flex items-center gap-2 rounded-md border px-2 py-1 font-bold transition hover:border-blue-600/40 max-sm:min-h-11',
            // No opacity on the hidden state: over an already muted foreground it
            // took the label under AA. The strikethrough, the greyed dot and the
            // cross carry the state instead.
            isHidden
                ? 'bg-muted/40 text-muted-foreground border-border'
                : 'bg-card text-foreground border-border',
        )}
        onClick={() => onToggle(type)}
    >
        <span
            className={cn(
                'size-3 rounded-md transition',
                getScheduleCalendarLegendDotClassName(tone),
                isHidden && 'opacity-50 grayscale',
            )}
            aria-hidden="true"
        />
        <span className={cn('truncate', isHidden && 'line-through')}>
            {label}
        </span>
        {/* A hidden type is an active filter, so it reads as a chip that can be
            cleared with the cross (design mockup 02-kalendarz). */}
        {isHidden && <XIcon className="size-3 shrink-0" aria-hidden="true" />}
    </button>
);
