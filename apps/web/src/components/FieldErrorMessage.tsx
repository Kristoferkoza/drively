import { cn } from '@/lib/cn';

interface FieldErrorMessageProps {
    id: string;
    message?: string | null;
    className?: string;
}

/** A field's error line, rendered empty at one line's height so the action below it does not move when it appears. */
export const FieldErrorMessage = ({
    id,
    message,
    className,
}: FieldErrorMessageProps) => (
    <p id={id} className={cn('text-danger-text min-h-lh text-sm', className)}>
        {message}
    </p>
);
