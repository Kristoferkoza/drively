import type { AriaAttributes } from 'react';

import { Label } from '@/components/ui/label';

import { cn } from '@/lib/cn';

interface SelectLabelProps {
    htmlFor: string;
    label: string;
    showLabel: boolean;
    invalid: AriaAttributes['aria-invalid'];
    className?: string;
}

export const SelectLabel = ({
    htmlFor,
    label,
    showLabel,
    invalid,
    className,
}: SelectLabelProps) => (
    <Label
        htmlFor={htmlFor}
        className={cn('whitespace-nowrap', !showLabel && 'sr-only', className)}
        aria-invalid={invalid}
    >
        {label}
    </Label>
);
