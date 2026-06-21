import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

import { scheduleCalendarHours } from '../constants';
import { getScheduleCalendarBodyHeight } from '../time';

interface ScheduleCalendarTimelineProps {
    children: ReactNode;
    columnsClassName: string;
}

/**
 * Shared desktop timeline scaffold.
 *
 * The first column contains hour labels and each child is expected to render one
 * date column. Keeping this component small makes it possible to reuse the same
 * grid for school, instructor and future resource calendars.
 */
export const ScheduleCalendarTimeline = ({
    children,
    columnsClassName,
}: ScheduleCalendarTimelineProps) => (
    <div className="overflow-x-auto">
        <div className={cn('min-w-[960px]', columnsClassName)}>
            <div className="border-r border-gray-100">
                <div className="bg-card sticky top-0 z-10 h-[57px] border-b border-gray-100" />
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
