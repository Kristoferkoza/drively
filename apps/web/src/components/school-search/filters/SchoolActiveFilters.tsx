import type { ActiveFilterChip } from '@/components/school-search/filter-types';
import { Button } from '@/components/ui/button';

import { ActiveFilterBadge } from './ActiveFilterBadge';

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
        <div className="border-primary/15 bg-primary/5 rounded-md border px-3 py-2">
            <div className="flex flex-wrap items-center gap-2">
                {activeFilters.map(({ key, ...filter }) => (
                    <ActiveFilterBadge key={key} {...filter} />
                ))}

                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-primary-text hover:bg-primary/10 hover:text-primary-text"
                    onClick={onClearAll}
                >
                    Wyczyść wszystkie filtry
                </Button>
            </div>
        </div>
    );
};
