import { DateTime } from '@/components/time/DateTime';

import { formatHourMinute } from '@/lib/formatters/date';

export const LessonTimeLabel = ({
    date,
    startTime,
    endTime,
}: {
    date: Date;
    startTime: string;
    endTime: string;
}) => (
    <div className="font-bold">
        <DateTime date={date} /> · {formatHourMinute(startTime)}-
        {formatHourMinute(endTime)}
    </div>
);
