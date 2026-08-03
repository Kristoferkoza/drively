import { Car, Info } from 'lucide-react';

import { IconText } from '@/components/IconText';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';

import { calculatePercent } from '@/lib/formatters/number';

import type { PracticeProgress } from '../lib/schemas';

interface CoursePracticeProgressRowProps {
    progress: PracticeProgress;
}

const hoursFormatter = new Intl.NumberFormat('pl-PL', {
    maximumFractionDigits: 2,
});

const formatHours = (value: number) => hoursFormatter.format(value);

const clampPercent = (value: number) => Math.min(100, Math.max(0, value));

export const CoursePracticeProgressRow = ({
    progress,
}: CoursePracticeProgressRowProps) => {
    const { required } = progress;
    // Fall back gracefully when an older backend response omits the richer
    // accounting, so the course page never crashes on a missing field.
    const used = progress.used ?? progress.done;
    const reserved = progress.reserved ?? 0;
    const usedWithReserved = used + reserved;

    const usedPercent = clampPercent(calculatePercent(used, required));
    const usedWithReservedPercent = clampPercent(
        calculatePercent(usedWithReserved, required),
    );
    const reservedSegmentPercent = Math.max(
        0,
        usedWithReservedPercent - usedPercent,
    );

    const summaryLabel = `Praktyka: ${formatHours(used)} wykorzystanych, ${formatHours(
        usedWithReserved,
    )} z rezerwacjami, limit ${formatHours(required)} godzin`;

    return (
        <div className="space-y-1.5">
            <div className="text-muted-foreground flex items-center justify-between gap-3 text-xs">
                <IconText icon={Car} iconClassName="size-3.5" className="gap-1">
                    Praktyka
                </IconText>

                <span className="flex items-center gap-1.5">
                    <span className="text-foreground font-bold">
                        {formatHours(used)}/{formatHours(usedWithReserved)}/
                        {formatHours(required)} h
                    </span>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <button
                                type="button"
                                aria-label="Co oznaczają te liczby godzin praktyki?"
                                className="focus-visible:focus-ring text-muted-foreground hover:text-foreground rounded-full transition-colors"
                            >
                                <Info className="size-3.5" aria-hidden="true" />
                            </button>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p className="font-bold">Godziny praktyki</p>
                            <ul className="mt-1 space-y-1">
                                <li>
                                    <span className="font-bold">
                                        {formatHours(used)}
                                    </span>{' '}
                                    - wykorzystane (zrealizowane + nieodbyte,
                                    np. nieobecność)
                                </li>
                                <li>
                                    <span className="font-bold">
                                        {formatHours(usedWithReserved)}
                                    </span>{' '}
                                    - wykorzystane + zarezerwowane na przyszłość
                                </li>
                                <li>
                                    <span className="font-bold">
                                        {formatHours(required)}
                                    </span>{' '}
                                    - limit godzin w kursie (może wzrosnąć po
                                    dokupieniu godzin)
                                </li>
                            </ul>
                        </TooltipContent>
                    </Tooltip>
                </span>
            </div>

            <div
                className="bg-primary/15 relative h-2 w-full overflow-hidden rounded-full"
                role="img"
                aria-label={summaryLabel}
            >
                <div
                    className="bg-primary absolute inset-y-0 left-0 rounded-full"
                    style={{ width: `${usedPercent}%` }}
                />
                <div
                    className="bg-primary/40 absolute inset-y-0"
                    style={{
                        left: `${usedPercent}%`,
                        width: `${reservedSegmentPercent}%`,
                    }}
                />
            </div>
        </div>
    );
};
