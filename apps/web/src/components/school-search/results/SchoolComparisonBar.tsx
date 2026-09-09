'use client';

import { MAX_COMPARED_SCHOOLS } from '@/components/school-search/results/use-school-comparison';
import type { DrivingSchool } from '@/components/school-search/schemas';
import { Button } from '@/components/ui/button';

interface SchoolComparisonBarProps {
    selected: DrivingSchool[];
    onOpen: () => void;
    onClear: () => void;
}

/** Says plainly that one school is not a comparison rather than opening a single-column table. */
export const SchoolComparisonBar = ({
    selected,
    onOpen,
    onClear,
}: SchoolComparisonBarProps) => {
    if (selected.length === 0) return null;

    return (
        <div
            role="status"
            className="border-border bg-surface sticky bottom-4 z-40 flex flex-wrap items-center gap-3 rounded-lg border p-3"
        >
            <span className="text-foreground text-sm">
                Do porównania: {selected.length} z {MAX_COMPARED_SCHOOLS}
            </span>

            <span className="text-muted-foreground min-w-0 flex-1 truncate text-sm">
                {selected.map((school) => school.name).join(', ')}
            </span>

            <Button
                size="sm"
                onClick={onOpen}
                disabled={selected.length < 2}
                title={
                    selected.length < 2
                        ? 'Wybierz drugą szkołę, żeby było co zestawić'
                        : undefined
                }
            >
                Porównaj
            </Button>

            <Button size="sm" variant="outline" onClick={onClear}>
                Wyczyść
            </Button>
        </div>
    );
};
