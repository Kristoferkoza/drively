import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

import { scheduleCalendarHours } from '../constants';
import { getScheduleCalendarBodyHeight } from '../time';

interface ScheduleCalendarTimelineProps {
    children: ReactNode;
    columnsClassName: string;
    minWidthClassName?: string;
    hourRailClassName?: string;
}

/**
 * Shared timeline scaffold for both mobile and desktop schedule views.
 *
 * The first column contains hour labels and each child is expected to render one
 * date column. Mobile pages pass a single day column with no large minimum
 * width, while desktop pages pass seven day columns and keep horizontal scroll.
 */
export const ScheduleCalendarTimeline = ({
    children,
    columnsClassName,
    minWidthClassName = 'min-w-[960px]',
    hourRailClassName,
}: ScheduleCalendarTimelineProps) => (
    <div className="overflow-x-auto">
        <div className={cn(minWidthClassName, columnsClassName)}>
            <div className={cn('border-r border-gray-100', hourRailClassName)}>
                <div className="bg-card sticky top-0 z-20 h-[57px] border-b border-gray-100" />
                <div style={{ height: `${getScheduleCalendarBodyHeight()}px` }}>
                    {scheduleCalendarHours.slice(0, -1).map((hour) => (
                        <div
                            key={hour}
                            className="text-muted-foreground h-[72px] border-b border-gray-100 pr-2 text-right text-xs"
                        >
                            {String(hour).padStart(2, '0')}:00
                        </div>
                    ))}
                </div>
            </div>
            {children}
        </div>
    </div>
);
