'use client';

import { cn } from '@/lib/cn';

import type { ScheduleCalendarViewParam } from '../types';

interface ScheduleCalendarViewSwitchProps {
    view: ScheduleCalendarViewParam;
    onSelectView: (view: ScheduleCalendarViewParam) => void;
}

const VIEW_OPTIONS: readonly {
    value: ScheduleCalendarViewParam;
    label: string;
}[] = [
    { value: 'dzien', label: 'Dzień' },
    { value: 'tydzien', label: 'Tydzień' },
];

/**
 * Day / week segmented control (mockup `docs/design/02-kalendarz.html`).
 *
 * Hidden below `md` on purpose: seven columns on a 390px screen are unreadable,
 * so the narrow layout is not a preference the user gets to make - it stays on
 * the day timeline and the control that would promise otherwise is not offered.
 * The switch is the only thing hidden; the calendar itself never loses a view.
 */
export const ScheduleCalendarViewSwitch = ({
    view,
    onSelectView,
}: ScheduleCalendarViewSwitchProps) => (
    <div
        role="group"
        aria-label="Widok kalendarza"
        className="border-border bg-card hidden overflow-hidden rounded-md border md:inline-flex"
    >
        {VIEW_OPTIONS.map((option) => {
            const isActive = option.value === view;

            return (
                <button
                    key={option.value}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => onSelectView(option.value)}
                    className={cn(
                        'focus-visible:ring-ring px-3 py-1.5 text-sm transition focus-visible:ring-2 focus-visible:outline-hidden focus-visible:ring-inset',
                        'border-border not-first:border-l',
                        isActive
                            ? 'text-primary-text bg-blue-600/8 font-bold'
                            : 'text-muted-foreground hover:bg-muted',
                    )}
                >
                    {option.label}
                </button>
            );
        })}
    </div>
);
