import { formatHourMinute } from '@/lib/formatters/date';

interface TimeRangeProps {
    startTime: string;
    endTime: string;
}

export const TimeRange = ({ startTime, endTime }: TimeRangeProps) => (
    <div className="flex w-10 flex-col items-center">
        <span className="text-sm font-bold tabular-nums">
            {formatHourMinute(startTime)}
        </span>
        <span className="text-muted-foreground text-xs tabular-nums">
            {formatHourMinute(endTime)}
        </span>
    </div>
);
