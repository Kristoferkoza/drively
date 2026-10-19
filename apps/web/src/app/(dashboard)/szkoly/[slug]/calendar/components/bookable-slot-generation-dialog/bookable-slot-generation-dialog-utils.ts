import { formatCountPl } from '@/utils/pluralize-pl';

import {
    sortBookableSlotDraftsChronologically,
    type BookableSlotDraft,
} from '../../lib/bookable-slot-generation';

export interface BookableSlotCommitErrorNotice {
    message: string;
    description?: string;
}

export const formatBookableSlotCount = (count: number) =>
    formatCountPl(count, {
        one: 'termin',
        few: 'terminy',
        many: 'terminów',
    });

const formatProposalCount = (count: number) =>
    formatCountPl(count, {
        one: 'propozycja',
        few: 'propozycje',
        many: 'propozycji',
    });

export const formatDeletedFreeSlotCount = (count: number) =>
    formatCountPl(count, {
        one: 'wolny termin',
        few: 'wolne terminy',
        many: 'wolnych terminów',
    });

export const formatBookableSlotDraftSummary = (
    draftCount: number,
    deletedFreeSlotCount: number,
) => {
    const proposalCountLabel = formatProposalCount(draftCount);

    if (deletedFreeSlotCount === 0) {
        return proposalCountLabel;
    }

    return `${proposalCountLabel} · ${formatDeletedFreeSlotCount(
        deletedFreeSlotCount,
    )} do usunięcia`;
};

export const addBookableSlotDraftIds = (slots: BookableSlotDraft[]) =>
    slots.map((slot, index) => ({ ...slot, id: `${slot.id}-${index}` }));

export const buildBookableSlotGenerationCommitPayload = (
    drafts: readonly BookableSlotDraft[],
    existingSlotUuidsToDelete: readonly string[],
) =>
    JSON.stringify({
        existingSlotUuidsToDelete,
        slots: sortBookableSlotDraftsChronologically(drafts).map((slot) => ({
            date: slot.date,
            startTime: slot.startTime,
            endTime: slot.endTime,
            durationMinutes: Number(slot.durationMinutes),
        })),
    });

const addDaysIso = (isoDate: string, days: number): string => {
    const date = new Date(`${isoDate}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
};

/**
 * The preview never starts in the past: from today inside the visible week, or the
 * whole next week once the visible one is over.
 */
export const getGenerationDateRange = (
    selectedDateFrom: string,
    selectedDateTo: string,
    today: string,
): { dateFrom: string; dateTo: string } => {
    if (selectedDateTo < today) {
        const daysSinceMonday =
            (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
        const nextMonday = addDaysIso(today, 7 - daysSinceMonday);
        return { dateFrom: nextMonday, dateTo: addDaysIso(nextMonday, 6) };
    }
    return {
        dateFrom: selectedDateFrom < today ? today : selectedDateFrom,
        dateTo: selectedDateTo,
    };
};
