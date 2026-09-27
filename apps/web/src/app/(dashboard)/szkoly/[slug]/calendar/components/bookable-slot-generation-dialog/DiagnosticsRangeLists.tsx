'use client';

import {
    getBookableSlotGenerationBlockedRangeGroups,
    type BookableSlotGenerationBlockedRange,
    type BookableSlotGenerationRange,
    type BookableSlotGenerationReplacementRange,
} from '../../lib/bookable-slot-generation';
import { BookableSlotGenerationDayAccordionPill } from './BookableSlotGenerationDayAccordion';
import {
    formatBlockedRangeGroupCount,
    formatRange,
    getBlockedRangeGroupTitle,
} from './diagnostics-format';

export const RangeList = ({
    emptyLabel,
    ranges,
}: {
    emptyLabel: string;
    ranges: BookableSlotGenerationRange[];
}) => {
    if (ranges.length === 0) {
        return <p className="text-muted-foreground text-sm">{emptyLabel}</p>;
    }

    return (
        <ul className="grid gap-1 text-sm">
            {ranges.map((range) => (
                <li key={`${range.startTime}-${range.endTime}`}>
                    {formatRange(range)}
                </li>
            ))}
        </ul>
    );
};

export const ReplacementRangeList = ({
    ranges,
}: {
    ranges: BookableSlotGenerationReplacementRange[];
}) => (
    <ul className="grid gap-2">
        {ranges.map((range) => (
            <li
                key={range.uuid}
                className="bg-background rounded-md border border-blue-600/25 px-3 py-2"
            >
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-bold">{range.label}</span>
                    <span className="text-info-text">{formatRange(range)}</span>
                </div>
                <p className="text-info-text/80 mt-1">{range.description}</p>
            </li>
        ))}
    </ul>
);

export const BlockedRangeList = ({
    ranges,
}: {
    ranges: BookableSlotGenerationBlockedRange[];
}) => {
    if (ranges.length === 0) {
        return (
            <p className="text-muted-foreground text-sm">
                Brak blokad w dostępności instruktora.
            </p>
        );
    }

    const groups = getBookableSlotGenerationBlockedRangeGroups(ranges);

    return (
        <div className="grid gap-3 text-sm">
            {groups.map((group) => (
                <section
                    key={group.source}
                    className="bg-muted/20 rounded-lg border px-3 py-3"
                >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-bold">
                            {getBlockedRangeGroupTitle(group.source)}
                        </p>
                        <BookableSlotGenerationDayAccordionPill tone="default">
                            {formatBlockedRangeGroupCount(
                                group.source,
                                group.ranges.length,
                            )}
                        </BookableSlotGenerationDayAccordionPill>
                    </div>

                    <ul className="mt-3 grid gap-2">
                        {group.ranges.map((range) => (
                            <li
                                key={`${range.source}-${range.startTime}-${range.endTime}-${range.label}`}
                                className="bg-background rounded-md border px-3 py-2"
                            >
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                    <span className="font-bold">
                                        {range.label}
                                    </span>
                                    <span className="text-muted-foreground">
                                        {formatRange(range)}
                                    </span>
                                </div>
                                <p className="text-muted-foreground mt-1">
                                    {range.description}
                                </p>
                            </li>
                        ))}
                    </ul>
                </section>
            ))}
        </div>
    );
};
