import type { ReactNode } from 'react';

import { Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { scheduleCalendarHours } from '../constants';
import { formatScheduleCalendarDateParam } from '../date';
import {
    formatScheduleCalendarHour,
    getScheduleCalendarHourTop,
} from '../time';
import type { ScheduleCalendarEmptySlot } from '../types';

interface ScheduleCalendarEmptySlotLayerProps {
    day: Date;
    renderEmptySlotAction?: (slot: ScheduleCalendarEmptySlot) => ReactNode;
}

interface ScheduleCalendarEmptySlotTriggerProps {
    label?: string;
}

const getEmptySlotContext = (
    day: Date,
    hour: number,
): ScheduleCalendarEmptySlot => ({
    day,
    date: formatScheduleCalendarDateParam(day),
    startTime: formatScheduleCalendarHour(hour),
    endTime: formatScheduleCalendarHour(hour + 1),
});

/**
 * Compact trigger intended for empty timeline cells.
 *
 * The trigger remains invisible until the user hovers or focuses the hour cell.
 * Calendar feature modules can use it as a `DialogTrigger` child while keeping a
 * consistent visual affordance for creating new schedule items.
 */
export const ScheduleCalendarEmptySlotTrigger = ({
    label = 'Dodaj wpis w tym miejscu',
}: ScheduleCalendarEmptySlotTriggerProps) => (
    <Button
        type="button"
        variant="secondary"
        size="circle"
        className="pointer-events-auto absolute top-1/2 left-1/2 size-8 -translate-x-1/2 -translate-y-1/2 border border-dashed border-primary/40 bg-background/95 text-primary opacity-0 shadow-sm backdrop-blur transition group-hover/empty-slot:opacity-100 group-focus-within/empty-slot:opacity-100 hover:bg-primary hover:text-primary-foreground"
        aria-label={label}
    >
        <Plus className="size-4" aria-hidden="true" />
    </Button>
);

/**
 * Interactive background layer for empty hour cells.
 *
 * Event cards sit above this layer, so the plus button appears only where the
 * user points at unused grid space. The layer intentionally works in both the
 * single-day mobile timeline and the wider desktop week timeline.
 */
export const ScheduleCalendarEmptySlotLayer = ({
    day,
    renderEmptySlotAction,
}: ScheduleCalendarEmptySlotLayerProps) => {
    if (!renderEmptySlotAction) return null;

    return (
        <div className="absolute inset-0 z-[15]">
            {scheduleCalendarHours.slice(0, -1).map((hour) => {
                const slot = getEmptySlotContext(day, hour);

                return (
                    <div
                        key={`${slot.date}-${slot.startTime}`}
                        className="group/empty-slot absolute inset-x-1 rounded-xl"
                        style={{
                            top: `${getScheduleCalendarHourTop(hour)}%`,
                            height: `${getScheduleCalendarHourTop(hour + 1) - getScheduleCalendarHourTop(hour)}%`,
                        }}
                    >
                        {renderEmptySlotAction(slot)}
                    </div>
                );
            })}
        </div>
    );
};
