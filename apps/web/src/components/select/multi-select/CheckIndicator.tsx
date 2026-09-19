import { CheckIcon } from 'lucide-react';

interface CheckIndicatorProps extends React.HTMLAttributes<HTMLDivElement> {
    checked: boolean;
    disabled?: boolean;
}

export const CheckIndicator = ({ checked, disabled }: CheckIndicatorProps) => (
    <div
        data-checked={checked}
        data-disabled={disabled || undefined}
        aria-hidden="true"
        // The same box as `ui/checkbox.tsx`, because a reader who knows one
        // should not have to learn the other.
        className="bg-background data-disabled:border-muted-foreground/50 border-input data-[checked=true]:bg-primary data-[checked=true]:text-primary-foreground data-[checked=true]:border-primary flex size-4 shrink-0 items-center justify-center rounded-sm border"
    >
        {checked && (
            <CheckIcon className="-mb-0.5 w-2.5 shrink-0" aria-hidden="true" />
        )}
    </div>
);
