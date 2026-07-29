import { cn } from '@/lib/cn';

import { getScheduleCalendarEventPatternClassName } from '../styles';
import type { ScheduleCalendarLegendItem } from '../types';

interface ScheduleCalendarLegendPatternKeyProps {
    items: readonly ScheduleCalendarLegendItem[];
}

/**
 * Static key for the card textures used next to colour.
 *
 * These entries are not filters: a lesson status is not a filterable event
 * type, and offering a chip that toggles nothing would be worse than no chip at
 * all. They are plain swatches drawn with the very classes the cards use, so
 * the key cannot drift from what the grid renders.
 */
export const ScheduleCalendarLegendPatternKey = ({
    items,
}: ScheduleCalendarLegendPatternKeyProps) => (
    <div className="text-muted-foreground flex flex-wrap items-center gap-3 text-xs">
        {items.map((item) => (
            <span key={item.type} className="inline-flex items-center gap-1.5">
                <span
                    aria-hidden="true"
                    className={cn(
                        // A wider swatch than a dot: a 12px square cannot show
                        // dashes or a hatch, and a key you have to squint at is
                        // not a key.
                        'border-border h-3.5 w-7 shrink-0 rounded-md border',
                        getScheduleCalendarEventPatternClassName(item.pattern),
                    )}
                />
                {item.label}
            </span>
        ))}
    </div>
);
