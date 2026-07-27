import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface SegmentedProgressProps {
    /** Units already completed. */
    done: number;
    /** Units required to finish. */
    total: number;
    /**
     * Text below the segments. Mandatory: the progress is never carried by the
     * squares alone, so it survives greyscale and a screen reader.
     */
    caption: ReactNode;
    /** Unit named in the accessible label, e.g. "godzin". */
    unitLabel?: string;
    className?: string;
}

// ponytail: one square per unit, which suits course hours (tens). A metric
// counted in hundreds would need bucketing before it lands here.
const MAX_RENDERED_SEGMENTS = 120;

/**
 * Course progress drawn as square segments instead of a filled bar.
 *
 * The square is the recurring signal of the "Tablica" theme: done units are
 * solid, the unit in progress is outlined and glows in dark, the rest stay as
 * empty outlines (design mockup 04-karta-kursanta).
 */
export const SegmentedProgress = ({
    done,
    total,
    caption,
    unitLabel = 'godzin',
    className,
}: SegmentedProgressProps) => {
    const safeTotal = Math.max(0, Math.min(total, MAX_RENDERED_SEGMENTS));
    const safeDone = Math.max(0, Math.min(done, safeTotal));

    return (
        <div className={className}>
            <div
                className="flex flex-wrap gap-1"
                role="img"
                aria-label={`Postęp: ${done} z ${total} ${unitLabel}`}
            >
                {Array.from({ length: safeTotal }, (_, index) => (
                    <span
                        key={index}
                        className={cn(
                            'size-3 shrink-0 rounded-[3px]',
                            index < safeDone && 'bg-primary',
                            index === safeDone &&
                                'bg-card border-primary-text border-2',
                            index > safeDone && 'border-border border',
                        )}
                    />
                ))}
            </div>
            <p className="text-muted-foreground mt-2 text-xs tabular-nums">
                {caption}
            </p>
        </div>
    );
};
