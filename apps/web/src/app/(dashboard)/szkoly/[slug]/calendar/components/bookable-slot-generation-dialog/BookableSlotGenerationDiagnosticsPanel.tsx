'use client';

import { useMemo, useState } from 'react';

import { Info } from 'lucide-react';

import { Checkbox } from '@/components/ui/checkbox';

import { cn } from '@/lib/cn';
import { formatCountPl, formatDaysPl } from '@/utils/pluralize-pl';

import {
    getBookableSlotGenerationBlockedRangeGroups,
    getGeneratedBookableSlotPreviewDayBadges,
    getGeneratedBookableSlotPreviewSummary,
    isGeneratedBookableSlotPreviewDayMatchingAttentionFilter,
    isGeneratedBookableSlotPreviewDayRequiringAttention,
    type BookableSlotGenerationBlockedRange,
    type BookableSlotGenerationPreview,
    type BookableSlotGenerationRange,
    type BookableSlotGenerationReplacementRange,
    type GeneratedBookableSlotDay,
    type GeneratedBookableSlotPreviewAttentionFilter,
} from '../../lib/bookable-slot-generation';
import {
    BookableSlotGenerationDayAccordion,
    BookableSlotGenerationDayAccordionItem,
    BookableSlotGenerationDayAccordionPill,
} from './BookableSlotGenerationDayAccordion';
import {
    formatBookableSlotCount,
    formatDeletedFreeSlotCount,
} from './bookable-slot-generation-dialog-utils';

interface BookableSlotGenerationDiagnosticsPanelProps {
    preview: BookableSlotGenerationPreview;
}

const formatRange = (range: BookableSlotGenerationRange) =>
    `${range.startTime}-${range.endTime} (${range.durationMinutes} min)`;

const getDefaultOpenDays = (days: GeneratedBookableSlotDay[]) =>
    days
        .filter(isGeneratedBookableSlotPreviewDayRequiringAttention)
        .map((day) => day.date);

const formatFreeRangeCount = (count: number) =>
    formatCountPl(count, {
        one: 'wolny zakres',
        few: 'wolne zakresy',
        many: 'wolnych zakresów',
    });

const formatBlockedRangeCount = (count: number) =>
    formatCountPl(count, {
        one: 'blokada',
        few: 'blokady',
        many: 'blokad',
    });

const formatScheduledLessonBlockCount = (count: number) =>
    formatCountPl(count, {
        one: 'blokada lekcją',
        few: 'blokady lekcjami',
        many: 'blokad lekcjami',
    });

const formatInstructorUnavailabilityBlockCount = (count: number) =>
    formatCountPl(count, {
        one: 'blokada niedostępnością',
        few: 'blokady niedostępnościami',
        many: 'blokad niedostępnościami',
    });

const formatExistingBookableSlotBlockCount = (count: number) =>
    formatCountPl(count, {
        one: 'blokada istniejącym slotem',
        few: 'blokady istniejącymi slotami',
        many: 'blokad istniejącymi slotami',
    });

const formatBlockedRangeGroupCount = (
    source: BookableSlotGenerationBlockedRange['source'],
    count: number,
) => {
    switch (source) {
        case 'scheduled_lesson':
            return formatScheduledLessonBlockCount(count);
        case 'instructor_unavailability':
            return formatInstructorUnavailabilityBlockCount(count);
        case 'existing_bookable_slot':
            return formatExistingBookableSlotBlockCount(count);
        default: {
            const _exhaustive: never = source;
            return _exhaustive;
        }
    }
};

const getBlockedRangeGroupTitle = (
    source: BookableSlotGenerationBlockedRange['source'],
) => {
    switch (source) {
        case 'scheduled_lesson':
            return 'Lekcje';
        case 'instructor_unavailability':
            return 'Niedostępności';
        case 'existing_bookable_slot':
            return 'Istniejące sloty';
        default: {
            const _exhaustive: never = source;
            return _exhaustive;
        }
    }
};

const formatAttentionDayCount = (count: number) =>
    formatCountPl(count, {
        one: 'dzień wymagający uwagi',
        few: 'dni wymagające uwagi',
        many: 'dni wymagających uwagi',
    });

const formatHiddenDayCount = (count: number) =>
    formatCountPl(count, {
        one: 'ukryty dzień',
        few: 'ukryte dni',
        many: 'ukrytych dni',
    });

const formatReadyDayCount = (count: number) =>
    formatCountPl(count, {
        one: 'dzień gotowy',
        few: 'dni gotowe',
        many: 'dni gotowych',
    });

const formatNoSlotDayCount = (count: number) =>
    formatCountPl(count, {
        one: 'dzień bez slotów',
        few: 'dni bez slotów',
        many: 'dni bez slotów',
    });

const formatWarningDayCount = (count: number) =>
    formatCountPl(count, {
        one: 'dzień z ostrzeżeniem',
        few: 'dni z ostrzeżeniami',
        many: 'dni z ostrzeżeniami',
    });

const formatBlockedDayCount = (count: number) =>
    formatCountPl(count, {
        one: 'dzień z blokadami',
        few: 'dni z blokadami',
        many: 'dni z blokadami',
    });

const formatNoAvailabilityWarningCount = (count: number) =>
    formatCountPl(count, {
        one: 'brak dostępności',
        few: 'braki dostępności',
        many: 'braków dostępności',
    });

const formatFullyBlockedWarningCount = (count: number) =>
    formatCountPl(count, {
        one: 'całość zablokowana',
        few: 'dni w całości zablokowane',
        many: 'dni w całości zablokowanych',
    });

const formatPastDayWarningCount = (count: number) =>
    formatCountPl(count, {
        one: 'przeszły dzień',
        few: 'przeszłe dni',
        many: 'przeszłych dni',
    });

const formatTooShortRemainingRangeWarningCount = (count: number) =>
    formatCountPl(count, {
        one: 'za krótki zakres',
        few: 'za krótkie zakresy',
        many: 'za krótkich zakresów',
    });

const formatReplacementSlotCount = (count: number) =>
    formatCountPl(count, {
        one: 'slot do zastąpienia',
        few: 'sloty do zastąpienia',
        many: 'slotów do zastąpienia',
    });

const formatDiagnosticsBadgeLabel = (
    badge: ReturnType<typeof getGeneratedBookableSlotPreviewDayBadges>[number],
) => {
    switch (badge.type) {
        case 'no_slots':
            return 'brak slotów';
        case 'no_availability':
            return formatNoAvailabilityWarningCount(badge.count);
        case 'fully_blocked':
            return formatFullyBlockedWarningCount(badge.count);
        case 'past_day':
            return formatPastDayWarningCount(badge.count);
        case 'too_short_remaining_range':
            return formatTooShortRemainingRangeWarningCount(badge.count);
        case 'blocked_scheduled_lesson':
            return formatScheduledLessonBlockCount(badge.count);
        case 'blocked_instructor_unavailability':
            return formatInstructorUnavailabilityBlockCount(badge.count);
        case 'blocked_existing_bookable_slot':
            return formatExistingBookableSlotBlockCount(badge.count);
        case 'replacement':
            return formatReplacementSlotCount(badge.count);
        default: {
            const _exhaustive: never = badge.type;
            return _exhaustive;
        }
    }
};

const attentionFilters: {
    label: string;
    value: GeneratedBookableSlotPreviewAttentionFilter;
}[] = [
    { label: 'Wszystkie', value: 'all' },
    { label: 'Brak slotów', value: 'no_slots' },
    { label: 'Brak dostępności', value: 'no_availability' },
    { label: 'Całość zablokowana', value: 'fully_blocked' },
    { label: 'Przeszły dzień', value: 'past_day' },
    { label: 'Za krótki zakres', value: 'too_short_remaining_range' },
    { label: 'Blokady: lekcje', value: 'blocked_scheduled_lesson' },
    {
        label: 'Blokady: niedostępności',
        value: 'blocked_instructor_unavailability',
    },
    { label: 'Blokady: sloty', value: 'blocked_existing_bookable_slot' },
];

const getDaySummary = (day: GeneratedBookableSlotDay) =>
    `${formatBookableSlotCount(day.slots.length)} · ${formatFreeRangeCount(
        day.diagnostics.remainingRanges.length,
    )} · ${formatBlockedRangeCount(day.diagnostics.blockedRanges.length)}`;

const getDayAccordionTone = (day: GeneratedBookableSlotDay) => {
    if (day.slots.length === 0) {
        return 'danger';
    }

    if (day.diagnostics.warnings.length > 0) {
        return 'warning';
    }

    return 'default';
};

const RangeList = ({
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

const ReplacementRangeList = ({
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

const BlockedRangeList = ({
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

const DiagnosticsDaySummary = ({ day }: { day: GeneratedBookableSlotDay }) => {
    const badges = getGeneratedBookableSlotPreviewDayBadges(day);

    return (
        <div className="flex flex-wrap items-center gap-2 text-sm font-normal">
            <span className="text-muted-foreground">{getDaySummary(day)}</span>
            {badges.map((badge) => (
                <BookableSlotGenerationDayAccordionPill
                    key={badge.type}
                    tone={badge.tone}
                >
                    {formatDiagnosticsBadgeLabel(badge)}
                </BookableSlotGenerationDayAccordionPill>
            ))}
        </div>
    );
};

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

const DiagnosticsSummary = ({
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

const DiagnosticsDayContent = ({ day }: { day: GeneratedBookableSlotDay }) => (
    <div className="grid gap-4 p-4">
        <p className="text-muted-foreground text-sm">
            {day.diagnostics.message}
        </p>

        <div className="grid gap-4 md:grid-cols-3">
            <div className="grid gap-2">
                <p className="font-bold">Dostępność instruktora</p>
                <RangeList
                    ranges={day.diagnostics.availabilityRanges}
                    emptyLabel="Instruktor nie ma dostępności w tym dniu."
                />
            </div>
            <div className="grid gap-2">
                <p className="font-bold">Po odjęciu blokad</p>
                <RangeList
                    ranges={day.diagnostics.remainingRanges}
                    emptyLabel="Nie został żaden wolny zakres."
                />
            </div>
            <div className="grid gap-2">
                <p className="font-bold">Blokady</p>
                <BlockedRangeList ranges={day.diagnostics.blockedRanges} />
            </div>
        </div>

        {day.diagnostics.replacementRanges.length > 0 && (
            <div className="text-info-text grid gap-2 rounded-lg border border-blue-600/25 bg-blue-600/10 px-4 py-3 text-sm">
                <p className="font-bold">Wolne sloty do zastąpienia</p>
                <p className="text-info-text/80">
                    Te sloty zostaną usunięte przy zapisie, bo są bezpieczne do
                    zastąpienia nowo wygenerowanym planem.
                </p>
                <ReplacementRangeList
                    ranges={day.diagnostics.replacementRanges}
                />
            </div>
        )}

        {day.diagnostics.warnings.length > 0 && (
            <div className="text-warning-text rounded-lg border border-yellow-500/30 bg-yellow-500/12 px-4 py-3 text-sm">
                <p className="font-bold">Warto sprawdzić ten dzień</p>
                <ul className="mt-2 grid list-disc gap-1 pl-4">
                    {day.diagnostics.warnings.map((warning) => (
                        <li key={warning.code}>{warning.message}</li>
                    ))}
                </ul>
            </div>
        )}
    </div>
);

export const BookableSlotGenerationDiagnosticsPanel = ({
    preview,
}: BookableSlotGenerationDiagnosticsPanelProps) => {
    const [showOnlyAttentionDays, setShowOnlyAttentionDays] = useState(false);
    const [attentionFilter, setAttentionFilter] =
        useState<GeneratedBookableSlotPreviewAttentionFilter>('all');

    const attentionDays = useMemo(
        () =>
            preview.days.filter(
                isGeneratedBookableSlotPreviewDayRequiringAttention,
            ),
        [preview.days],
    );
    const filteredAttentionDays = useMemo(
        () =>
            preview.days.filter((day) =>
                isGeneratedBookableSlotPreviewDayMatchingAttentionFilter(
                    day,
                    attentionFilter,
                ),
            ),
        [attentionFilter, preview.days],
    );
    const visibleDays = showOnlyAttentionDays
        ? filteredAttentionDays
        : preview.days;
    const hiddenDayCount = preview.days.length - visibleDays.length;

    return (
        <div className="rounded-lg border p-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex items-start gap-2">
                    <Info
                        className="mt-0.5 size-4 shrink-0"
                        aria-hidden="true"
                    />
                    <div className="grid gap-1">
                        <h3 className="font-bold">Diagnostyka podglądu</h3>
                        <p className="text-muted-foreground text-sm">
                            Sprawdź, z jakiej dostępności korzysta generator i
                            co zostało odjęte przed utworzeniem propozycji.
                        </p>
                    </div>
                </div>

                <label
                    htmlFor="bookable-slot-generation-attention-days-only"
                    className="bg-muted/30 flex items-start gap-3 rounded-lg border px-3 py-2 text-sm max-sm:min-h-11 lg:max-w-xs"
                >
                    <Checkbox
                        id="bookable-slot-generation-attention-days-only"
                        checked={showOnlyAttentionDays}
                        onCheckedChange={(checked) => {
                            const shouldShowAttentionDays = checked === true;
                            setShowOnlyAttentionDays(shouldShowAttentionDays);
                            if (!shouldShowAttentionDays) {
                                setAttentionFilter('all');
                            }
                        }}
                    />
                    <span className="grid gap-1 leading-none">
                        <span className="font-bold">
                            Pokaż tylko dni wymagające uwagi
                        </span>
                        <span className="text-muted-foreground leading-snug font-normal">
                            {formatAttentionDayCount(attentionDays.length)} z{' '}
                            {formatDaysPl(preview.days.length)} w podglądzie.
                        </span>
                    </span>
                </label>
            </div>

            <DiagnosticsSummary preview={preview} />

            {showOnlyAttentionDays && (
                <div className="bg-muted/30 mt-4 grid gap-2 rounded-lg border px-4 py-3">
                    <p className="text-sm font-bold">Typ uwagi</p>
                    <div className="flex flex-wrap gap-2">
                        {attentionFilters.map((filter) => {
                            const isActive = filter.value === attentionFilter;

                            return (
                                <button
                                    key={filter.value}
                                    type="button"
                                    className={cn(
                                        'rounded-full border px-3 py-1 text-sm font-bold transition-colors',
                                        isActive
                                            ? 'border-primary bg-primary text-primary-foreground'
                                            : 'border-border bg-background text-muted-foreground hover:bg-muted',
                                    )}
                                    onClick={() => {
                                        setAttentionFilter(filter.value);
                                    }}
                                >
                                    {filter.label}
                                </button>
                            );
                        })}
                    </div>
                    <p className="text-muted-foreground text-sm">
                        Filtr korzysta z kodów ostrzeżeń i typów blokad z
                        backendu, więc nie zależy od treści komunikatów.
                    </p>
                </div>
            )}

            {showOnlyAttentionDays && hiddenDayCount > 0 && (
                <p className="bg-muted/30 text-muted-foreground mt-4 rounded-lg border px-4 py-3 text-sm">
                    Ukryto {formatHiddenDayCount(hiddenDayCount)}. Te dni nie
                    pasują do aktualnego filtra diagnostyki.
                </p>
            )}

            {visibleDays.length === 0 ? (
                <p className="text-success-text mt-4 rounded-lg border border-green-600/25 bg-green-600/10 px-4 py-3 text-sm">
                    Brak dni pasujących do aktualnego filtra diagnostyki. Zmień
                    typ uwagi albo pokaż pełną listę dni.
                </p>
            ) : (
                <BookableSlotGenerationDayAccordion
                    key={
                        showOnlyAttentionDays
                            ? `attention-${attentionFilter}`
                            : 'all'
                    }
                    defaultValue={getDefaultOpenDays(visibleDays)}
                >
                    {visibleDays.map((day) => (
                        <BookableSlotGenerationDayAccordionItem
                            key={day.date}
                            value={day.date}
                            title={day.date}
                            description={day.diagnostics.message}
                            tone={getDayAccordionTone(day)}
                            summary={<DiagnosticsDaySummary day={day} />}
                        >
                            <DiagnosticsDayContent day={day} />
                        </BookableSlotGenerationDayAccordionItem>
                    ))}
                </BookableSlotGenerationDayAccordion>
            )}
        </div>
    );
};
