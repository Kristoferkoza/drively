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
    <div
        className={cn(
            'border-input bg-muted/40 rounded-md border px-4 py-3',
            className,
        )}
    >
        <p className="text-muted-foreground text-xs font-bold uppercase tracking-wide">
            {label}
        </p>
        <p className="mt-1 truncate text-sm font-bold">{value}</p>
        {description ? (
            <p className="text-muted-foreground mt-1 text-xs">
                {description}
            </p>
        ) : null}
    </div>
);
