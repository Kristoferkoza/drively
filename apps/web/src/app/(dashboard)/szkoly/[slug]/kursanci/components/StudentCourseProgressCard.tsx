import {
    DetailSectionCard,
    DetailSectionTitle,
} from '@/components/DetailSectionCard';
import { SegmentedProgressLegend } from '@/components/SegmentedProgress';

import { getCombinedTheoryProgress } from '@/app/(dashboard)/moje-kursy/lib/utils';
import { formatTheoryAndFirstAidHours } from '@/lib/course-first-aid-hours';
import { formatPracticeHours } from '@/lib/formatters/number';

import type { SchoolStudentDetail } from '../lib/schemas';
import { ProgressSummary } from './ProgressSummary';

interface StudentCourseProgressCardProps {
    progress: SchoolStudentDetail['progress'];
    balance: SchoolStudentDetail['practiceBalance'];
}

const getFootnotes = (
    balance: StudentCourseProgressCardProps['balance'],
): string[] => {
    const notes: string[] = [];

    if (balance.additionalPurchasedUnits > 0) {
        notes.push(
            `Jazdy dodatkowe: ${formatPracticeHours(balance.additionalAvailableUnits)} dostępne z ${formatPracticeHours(balance.additionalPurchasedUnits)} kupionych`,
        );
    }

    if (balance.noShowUnits > 0) {
        notes.push(`Nieobecności: ${formatPracticeHours(balance.noShowUnits)}`);
    }

    if (balance.lateCancellationLostUnits > 0) {
        notes.push(
            `Utracone późnym odwołaniem: ${formatPracticeHours(balance.lateCancellationLostUnits)}`,
        );
    }

    return notes;
};

export const StudentCourseProgressCard = ({
    progress,
    balance,
}: StudentCourseProgressCardProps) => {
    const footnotes = getFootnotes(balance);
    // First aid is a legal subset of theory hours, not a separate
    // block next to it.
    const theoryProgress = getCombinedTheoryProgress(
        progress.theory,
        progress.firstAid,
    );

    return (
        <DetailSectionCard
            header={
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <DetailSectionTitle>Postęp kursu</DetailSectionTitle>
                    {/* One key for both bars: the squares mean the same thing in
                    each of them, and repeating it under every bar was twice the
                    ink for one piece of information. */}
                    <SegmentedProgressLegend />
                </div>
            }
        >
            <ProgressSummary
                label="Teoria"
                value={theoryProgress}
                note={formatTheoryAndFirstAidHours(
                    progress.theory,
                    progress.firstAid,
                )}
            />
            <ProgressSummary label="Praktyka" value={progress.practice} />

            {/* The squares count only required hours, so extra hours and no-shows are named here:
                both change what the office does next. */}
            {footnotes.length > 0 && (
                <p className="text-muted-foreground border-border border-t pt-3 text-xs">
                    {footnotes.join(' · ')}
                </p>
            )}
        </DetailSectionCard>
    );
};
