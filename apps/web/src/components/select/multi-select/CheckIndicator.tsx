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
        className="bg-background data-disabled:border-muted-foreground/50 border-muted-foreground flex size-4 shrink-0 items-center justify-center rounded-md border-2 data-[checked=true]:border-green-300 data-[checked=true]:bg-green-300 data-[checked=true]:text-gray-950"
    >
        {checked && (
            <CheckIcon className="-mb-0.5 w-2.5 shrink-0" aria-hidden="true" />
        )}
    </div>
);
