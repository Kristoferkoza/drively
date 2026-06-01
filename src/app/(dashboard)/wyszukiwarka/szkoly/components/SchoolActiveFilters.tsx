import { XIcon } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export interface ActiveFilterChip {
    key: string;
    label: string;
    onRemove: () => void;
}

const ActiveFilterBadge = ({
    label,
    onRemove,
}: Omit<ActiveFilterChip, 'key'>) => (
    <Badge className="gap-1 pr-1" showIcon={false}>
        <span>{label}</span>
        <button
            type="button"
            className="hover:bg-background/80 rounded-sm p-0.5"
            onClick={onRemove}
            aria-label={`Usuń filtr: ${label}`}
        >
            <XIcon className="size-3" aria-hidden="true" />
        </button>
    </Badge>
);

interface SchoolActiveFiltersProps {
    activeFilters: ActiveFilterChip[];
    onClearAll: () => void;
}

export const SchoolActiveFilters = ({
    activeFilters,
    onClearAll,
}: SchoolActiveFiltersProps) => {
    if (activeFilters.length === 0) return null;

    return (
        <div className="flex flex-wrap items-center gap-2">
            {activeFilters.map(({ key, ...filter }) => (
                <ActiveFilterBadge key={key} {...filter} />
            ))}

            <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onClearAll}
            >
                Wyczyść wszystkie filtry
            </Button>
        </div>
    );
};
