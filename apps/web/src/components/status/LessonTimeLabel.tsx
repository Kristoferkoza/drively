import { DateTime } from '@/components/time/DateTime';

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
        <DateTime date={date} /> · {startTime.slice(0, 5)}-{endTime.slice(0, 5)}
    </div>
);
