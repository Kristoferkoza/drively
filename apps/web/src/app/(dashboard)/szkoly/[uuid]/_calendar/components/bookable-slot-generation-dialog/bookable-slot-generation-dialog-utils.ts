import { formatCountPl } from '@/utils/pluralizePl';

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
        one: 'slot',
        few: 'sloty',
        many: 'slotów',
    });

export const formatProposalCount = (count: number) =>
    formatCountPl(count, {
        one: 'propozycja',
        few: 'propozycje',
        many: 'propozycji',
    });

export const formatDeletedFreeSlotCount = (count: number) =>
    formatCountPl(count, {
        one: 'wolny slot',
        few: 'wolne sloty',
        many: 'wolnych slotów',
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
