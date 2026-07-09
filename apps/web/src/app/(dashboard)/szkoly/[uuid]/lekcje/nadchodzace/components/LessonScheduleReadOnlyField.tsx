import { cn } from '@/lib/cn';

interface LessonScheduleReadOnlyFieldProps {
    label: string;
    value: string;
    description?: string;
    className?: string;
}

export const LessonScheduleReadOnlyField = ({
    label,
    value,
    description,
    className,
}: LessonScheduleReadOnlyFieldProps) => (
    <div className={cn('min-w-0', className)}>
        <p className="text-sm font-bold">{label}</p>
        <p className="mt-3 truncate text-base">{value}</p>
        {description ? (
            <p className="text-muted-foreground mt-2 truncate text-sm">
                {description}
            </p>
        ) : null}
    </div>
);
