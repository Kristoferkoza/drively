const formatHourMinute = (time: string) =>
    time.length >= 5 ? time.slice(0, 5) : time;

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
