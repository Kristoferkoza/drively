'use client';

import { cn } from '@/lib/cn';

import {
    getGeneratedBookableSlotPreviewSummary,
    type BookableSlotGenerationPreview,
} from '../../lib/bookable-slot-generation';
import {
    formatBookableSlotCount,
    formatDeletedFreeSlotCount,
} from './bookable-slot-generation-dialog-utils';
import {
    formatBlockedDayCount,
    formatExistingBookableSlotBlockCount,
    formatInstructorUnavailabilityBlockCount,
    formatNoSlotDayCount,
    formatReadyDayCount,
    formatScheduledLessonBlockCount,
    formatWarningDayCount,
} from './diagnostics-format';

type DiagnosticsSummaryTone = 'default' | 'success' | 'warning';

interface DiagnosticsSummaryCardProps {
    description: string;
    label: string;
    tone?: DiagnosticsSummaryTone;
    value: string | number;
}

const getDiagnosticsSummaryCardToneClassName = (
    tone: DiagnosticsSummaryTone,
) => {
    switch (tone) {
        case 'success':
            return 'border-green-600/25 bg-green-600/10 text-success-text';
        case 'warning':
            return 'border-yellow-500/30 bg-yellow-500/12 text-warning-text';
        case 'default':
            return 'border-border bg-muted/30';
        default: {
            const _exhaustive: never = tone;
            return _exhaustive;
        }
    }
};

const DiagnosticsSummaryCard = ({
    description,
    label,
    tone = 'default',
    value,
}: DiagnosticsSummaryCardProps) => (
    <div
        className={cn(
            'rounded-lg border px-4 py-3',
            getDiagnosticsSummaryCardToneClassName(tone),
        )}
    >
        <p className="text-muted-foreground text-xs font-bold tracking-wide uppercase">
            {label}
        </p>
        <p className="mt-2 text-2xl font-bold">{value}</p>
        <p className="text-muted-foreground mt-1 text-sm">{description}</p>
    </div>
);

export const DiagnosticsSummary = ({
    preview,
}: {
    preview: BookableSlotGenerationPreview;
}) => {
    const summary = getGeneratedBookableSlotPreviewSummary(preview);

    return (
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <DiagnosticsSummaryCard
                label="Gotowe dni"
                value={`${summary.readyDayCount}/${summary.totalDayCount}`}
                description={`${formatReadyDayCount(
                    summary.readyDayCount,
                )}, ${formatBookableSlotCount(summary.generatedSlotCount)} w podglądzie.`}
                tone={summary.attentionDayCount === 0 ? 'success' : 'default'}
            />
            <DiagnosticsSummaryCard
                label="Wymagają uwagi"
                value={summary.attentionDayCount}
                description={`${formatNoSlotDayCount(
                    summary.noSlotDayCount,
                )}, ${formatWarningDayCount(summary.warningDayCount)}.`}
                tone={summary.attentionDayCount > 0 ? 'warning' : 'success'}
            />
            <DiagnosticsSummaryCard
                label="Blokady"
                value={summary.blockedRangeCount}
                description={`${formatBlockedDayCount(
                    summary.blockedDayCount,
                )}: ${formatScheduledLessonBlockCount(
                    summary.scheduledLessonBlockCount,
                )}, ${formatInstructorUnavailabilityBlockCount(
                    summary.instructorUnavailabilityBlockCount,
                )}, ${formatExistingBookableSlotBlockCount(
                    summary.existingBookableSlotBlockCount,
                )}.`}
            />
            <DiagnosticsSummaryCard
                label="Do zastąpienia"
                value={summary.replacementSlotCount}
                description={`${formatDeletedFreeSlotCount(
                    summary.replacementSlotCount,
                )} przy zapisie.`}
            />
        </div>
    );
};
