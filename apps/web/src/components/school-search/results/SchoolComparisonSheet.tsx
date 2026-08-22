'use client';

import {
    buildComparison,
    comparisonIsInformative,
    type ComparedSchool,
} from '@/components/school-search/results/comparison';
import { Button } from '@/components/ui/button';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';

interface SchoolComparisonSheetProps {
    entries: ComparedSchool[];
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onClear: () => void;
}

/**
 * The comparison itself: one column per school, one row per field.
 *
 * A gap is rendered as a sentence saying what is missing, never as a dash. The
 * whole point of the row is that an unanswered question and a "nie" are
 * different answers, and a table that renders both the same way is worse than no
 * table at all.
 */
export const SchoolComparisonSheet = ({
    entries,
    open,
    onOpenChange,
    onClear,
}: SchoolComparisonSheetProps) => {
    const rows = buildComparison(entries);
    const isInformative = comparisonIsInformative(entries);

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent
                side="bottom"
                className="max-h-[85vh] overflow-y-auto"
            >
                <SheetHeader>
                    <SheetTitle>Porównanie szkół</SheetTitle>
                    <SheetDescription>
                        {isInformative
                            ? 'Puste pola nie są brakiem oferty, tylko brakiem danych, piszemy przy nich, czego brakuje.'
                            : 'Żadna z wybranych ofert nie jest jeszcze zweryfikowana i opisana, więc zestawienie pokazałoby same braki.'}
                    </SheetDescription>
                </SheetHeader>

                <div className="mt-4 overflow-x-auto">
                    <table className="w-full border-collapse text-sm">
                        <thead>
                            <tr>
                                <th className="text-muted-foreground w-32 pb-2 text-left font-normal">
                                    Pole
                                </th>
                                {entries.map(({ school }) => (
                                    <th
                                        key={school.uuid}
                                        className="text-foreground min-w-40 pb-2 text-left font-bold"
                                    >
                                        {school.name}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((row) => (
                                <tr
                                    key={row.key}
                                    className="border-border border-t"
                                >
                                    <th
                                        scope="row"
                                        className="text-muted-foreground py-2 pr-3 text-left align-top font-normal"
                                    >
                                        {row.label}
                                    </th>
                                    {row.cells.map((cell) => (
                                        <td
                                            key={`${row.key}-${cell.schoolUuid}`}
                                            className={
                                                cell.kind === 'value'
                                                    ? 'text-foreground py-2 pr-3 align-top tabular-nums'
                                                    : 'text-muted-foreground py-2 pr-3 align-top italic'
                                            }
                                        >
                                            {cell.text}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="mt-4 flex justify-end">
                    <Button variant="outline" onClick={onClear}>
                        Wyczyść wybór
                    </Button>
                </div>
            </SheetContent>
        </Sheet>
    );
};
