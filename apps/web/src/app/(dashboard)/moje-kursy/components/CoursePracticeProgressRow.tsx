import { Car, Info } from 'lucide-react';

import { IconText } from '@/components/IconText';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';

import { formatNumber } from '@/lib/formatters/number';
import { pluralizePl } from '@/utils/pluralizePl';

import type { PracticeProgress } from '../lib/schemas';
import { getPracticeProgressSegments } from '../lib/utils';

interface CoursePracticeProgressRowProps {
    progress: PracticeProgress;
}

export const CoursePracticeProgressRow = ({
    progress,
}: CoursePracticeProgressRowProps) => {
    const { required } = progress;
    const { used, usedWithReserved, usedPercent, reservedSegmentPercent } =
        getPracticeProgressSegments(progress);

    const summaryLabel = `Praktyka: ${formatNumber(used)} wykorzystanych, ${formatNumber(
        usedWithReserved,
    )} z rezerwacjami, limit ${formatNumber(required)} ${pluralizePl(required, {
        one: 'godzina',
        few: 'godziny',
        many: 'godzin',
    })}`;

    return (
        <div className="space-y-1.5">
            <div className="text-muted-foreground flex items-center justify-between gap-3 text-xs">
                <IconText icon={Car} iconClassName="size-3.5" className="gap-1">
                    Praktyka
                </IconText>

                <span className="flex items-center gap-1.5">
                    <span className="text-foreground font-bold">
                        {formatNumber(used)}/{formatNumber(usedWithReserved)}/
                        {formatNumber(required)} godz.
                    </span>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <button
                                type="button"
                                aria-label="Co oznaczają te liczby godzin praktyki?"
                                // 14 px of icon inside a sentence, so the hit
                                // area grows instead of the button: 15 px a
                                // side reaches 44 without moving a pixel. Safe
                                // here and not in a list, because the nearest
                                // other target is 128 px away.
                                className="focus-visible:focus-ring text-muted-foreground hover:text-foreground relative rounded-full transition-colors after:absolute after:-inset-[15px] after:content-['']"
                            >
                                <Info className="size-3.5" aria-hidden="true" />
                            </button>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p className="font-bold">Godziny praktyki</p>
                            <ul className="mt-1 space-y-1">
                                <li>
                                    <span className="font-bold">
                                        {formatNumber(used)}
                                    </span>{' '}
                                    - wykorzystane (zrealizowane + nieodbyte,
                                    np. nieobecność)
                                </li>
                                <li>
                                    <span className="font-bold">
                                        {formatNumber(usedWithReserved)}
                                    </span>{' '}
                                    - wykorzystane + zarezerwowane na przyszłość
                                </li>
                                <li>
                                    <span className="font-bold">
                                        {formatNumber(required)}
                                    </span>{' '}
                                    - limit godzin w kursie (może wzrosnąć po
                                    dokupieniu godzin)
                                </li>
                            </ul>
                        </TooltipContent>
                    </Tooltip>
                </span>
            </div>

            {/* Always on screen, not just in the hover-only tooltip above, so
                a duplicate first two numbers (nothing reserved yet) cannot be
                misread as "done equals required" and touch users - who never
                trigger the tooltip - still learn what each number means
                (QA-WEB-021). */}
            <p className="text-muted-foreground text-[11px] leading-tight">
                wykorzystane / wykorzystane+zarezerwowane / limit
            </p>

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
