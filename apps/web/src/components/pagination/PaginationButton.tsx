import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';

interface PaginationButtonProps extends React.HTMLAttributes<HTMLButtonElement> {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    onClick: () => void;
    disabled: boolean;
}

export const PaginationButton = ({
    icon: Icon,
    label,
    onClick,
    disabled,
    ...props
}: PaginationButtonProps) => (
    <Button
        className="size-5"
        size="circle"
        variant="ghost"
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        {...props}
    >
        <Icon
            className={cn(
                'size-5 shrink-0',
                disabled ? 'text-muted-foreground/40' : 'text-foreground',
            )}
            aria-hidden="true"
        />
    </Button>
);
