import type { ReactNode } from 'react';

import { Label } from '@/components/ui/label';

import { cn } from '@/lib/cn';

interface ReadOnlyProfileFieldProps {
    id: string;
    label: string;
    value: string;
    emptyValueText?: string;
    helpText?: ReactNode;
    displayClassName?: string;
}

export const ReadOnlyProfileField = ({
    id,
    label,
    value,
    emptyValueText = '-',
    helpText,
    displayClassName,
}: ReadOnlyProfileFieldProps) => {
    const describedBy = helpText ? `${id}-help` : undefined;

    return (
        <div className="space-y-2">
            <Label htmlFor={id}>{label}</Label>
            <div
                id={id}
                aria-describedby={describedBy}
                className={cn(
                    'bg-muted text-foreground rounded-md px-4 py-3',
                    !value && 'text-muted-foreground',
                    displayClassName,
                )}
            >
                {value || emptyValueText}
            </div>
            {helpText && (
                <p id={describedBy} className="text-muted-foreground text-xs">
                    {helpText}
                </p>
            )}
        </div>
    );
};
