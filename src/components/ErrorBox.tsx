import { CircleAlertIcon } from 'lucide-react';

import { cn } from '@/lib/cn';

interface ErrorBoxProps {
    ref?: React.Ref<HTMLDivElement>;
    className?: string;
    children: React.ReactNode;
}

export const ErrorBox = ({ ref, className, children }: ErrorBoxProps) => (
    <div
        ref={ref}
        className={cn(
            'text-danger-text flex w-full items-center gap-2.5 rounded-sm bg-red-600/10 px-4 py-3',
            className,
        )}
        role="alert"
    >
        <CircleAlertIcon className="size-6 shrink-0" aria-hidden="true" />
        <p>{children}</p>
    </div>
);
