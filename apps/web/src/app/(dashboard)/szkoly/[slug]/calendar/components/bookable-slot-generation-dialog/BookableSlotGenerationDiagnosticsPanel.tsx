'use client';

import { useMemo, useState } from 'react';

import { Info } from 'lucide-react';

import { Checkbox } from '@/components/ui/checkbox';

import { cn } from '@/lib/cn';
import { formatDaysPl } from '@/utils/pluralize-pl';

import {
    getGeneratedBookableSlotPreviewDayBadges,
    isGeneratedBookableSlotPreviewDayMatchingAttentionFilter,
    isGeneratedBookableSlotPreviewDayRequiringAttention,
    type BookableSlotGenerationPreview,
    type GeneratedBookableSlotDay,
    type GeneratedBookableSlotPreviewAttentionFilter,
} from '../../lib/bookable-slot-generation';
import {
    BookableSlotGenerationDayAccordion,
    BookableSlotGenerationDayAccordionItem,
    BookableSlotGenerationDayAccordionPill,
} from './BookableSlotGenerationDayAccordion';
import {
    BlockedRangeList,
    RangeList,
    ReplacementRangeList,
} from './DiagnosticsRangeLists';
import { DiagnosticsSummary } from './DiagnosticsSummary';
import {
    attentionFilters,
    formatAttentionDayCount,
    formatDiagnosticsBadgeLabel,
    formatHiddenDayCount,
    getDayAccordionTone,
    getDaySummary,
    getDefaultOpenDays,
} from './diagnostics-format';

interface BookableSlotGenerationDiagnosticsPanelProps {
    preview: BookableSlotGenerationPreview;
}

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
