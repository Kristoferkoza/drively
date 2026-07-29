import { SegmentedProgressLegend } from '@/components/SegmentedProgress';

import type { SchoolStudentDetail } from '../lib/schemas';
import { ProgressSummary } from './ProgressSummary';

interface StudentCourseProgressCardProps {
    progress: SchoolStudentDetail['progress'];
    balance: SchoolStudentDetail['practiceBalance'];
}

const formatUnits = (units: number) =>
    `${units.toLocaleString('pl-PL', { maximumFractionDigits: 1 })} godz.`;

const getFootnotes = (
    balance: StudentCourseProgressCardProps['balance'],
): string[] => {
    const notes: string[] = [];

    if (balance.additionalPurchasedUnits > 0) {
        notes.push(
            `Jazdy dodatkowe: ${formatUnits(balance.additionalAvailableUnits)} dostępne z ${formatUnits(balance.additionalPurchasedUnits)} kupionych`,
        );
    }

    if (balance.noShowUnits > 0) {
        notes.push(`Nieobecności: ${formatUnits(balance.noShowUnits)}`);
    }

    if (balance.lateCancellationLostUnits > 0) {
        notes.push(
            `Utracone późnym odwołaniem: ${formatUnits(balance.lateCancellationLostUnits)}`,
        );
    }

    return notes;
};

export const StudentCourseProgressCard = ({
    progress,
    balance,
}: StudentCourseProgressCardProps) => {
    const footnotes = getFootnotes(balance);

    return (
        <div className="bg-card space-y-3 rounded-lg border p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 className="font-heading text-sm font-bold">Postęp kursu</h2>
                {/* One key for all three bars: the squares mean the same thing in
                each of them, and repeating it under every bar was three times
                the ink for one piece of information. */}
                <SegmentedProgressLegend />
            </div>
            <ProgressSummary label="Teoria" value={progress.theory} />
            <ProgressSummary label="Pierwsza pomoc" value={progress.firstAid} />
            <ProgressSummary label="Praktyka" value={progress.practice} />

            {/* The squares only ever count the hours the course requires, so a
            student with extra hours bought or a lesson lost to a no-show reads
            as "30/30 and nothing else happened". Both are already tracked and
            both change what the office should do next, so the summary names
            them instead of leaving them one tab away. */}
            {footnotes.length > 0 && (
                <p className="text-muted-foreground border-border border-t pt-3 text-xs">
                    {footnotes.join(' · ')}
                </p>
            )}
        </div>
    );
};
