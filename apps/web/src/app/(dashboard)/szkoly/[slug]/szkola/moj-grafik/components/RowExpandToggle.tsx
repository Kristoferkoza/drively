import { ChevronDown } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';

interface RowExpandToggleProps {
    isOpen: boolean;
    onToggle: () => void;
    panelId: string;
    closedLabel: string;
}

export const RowExpandToggle = ({
    isOpen,
    onToggle,
    panelId,
    closedLabel,
}: RowExpandToggleProps) => (
    <Button
        type="button"
        variant="ghost"
        size="sm"
        icon={ChevronDown}
        iconPosition="end"
        iconClassName={cn('transition-transform', isOpen && 'rotate-180')}
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls={panelId}
    >
        {isOpen ? 'Zwiń' : closedLabel}
    </Button>
);
