'use client';

import { Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import type {
    BookableSlotDraft,
    BookableSlotDraftGapWarning,
    BookableSlotDraftGroup,
    BookableSlotDraftValidationResult,
} from '../../lib/bookable-slot-generation';
import { BookableSlotDraftAccordion } from './BookableSlotDraftAccordion';
import { BookableSlotGenerationStatusMessages } from './BookableSlotGenerationStatusMessages';
import {
    formatDeletedFreeSlotCount,
    formatProposalCount,
    type BookableSlotCommitErrorNotice,
} from './bookable-slot-generation-dialog-utils';

interface BookableSlotGenerationDraftReviewProps {
    schoolUuid: string;
    selectedInstructorUuid?: string;
    commitAction: (payload: FormData) => void;
    commitPending: boolean;
    commitPayload: string;
    draftSlots: BookableSlotDraft[];
    draftGroups: BookableSlotDraftGroup[];
    existingSlotUuidsToDelete: string[];
    invalidDraftSlotIds: Set<string>;
    draftGapWarningDates: Set<string>;
    draftValidation: BookableSlotDraftValidationResult;
    draftGapWarnings: BookableSlotDraftGapWarning[];
    commitErrorNotice: BookableSlotCommitErrorNotice | null;
    onAddDraftSlot: () => void;
    onDraftSlotChange: (
        id: string,
        patch: Partial<Omit<BookableSlotDraft, 'id'>>,
    ) => void;
    onDraftSlotStartTimeChange: (slot: BookableSlotDraft, value: string) => void;
    onDraftSlotDurationChange: (slot: BookableSlotDraft, value: string) => void;
    onDuplicateDraftSlot: (slot: BookableSlotDraft) => void;
    onCopyDraftSlotToNextDay: (slot: BookableSlotDraft) => void;
    onRemoveDraftSlot: (id: string) => void;
}

export const BookableSlotGenerationDraftReview = ({
    schoolUuid,
    selectedInstructorUuid,
    commitAction,
    commitPending,
    commitPayload,
    draftSlots,
    draftGroups,
    existingSlotUuidsToDelete,
    invalidDraftSlotIds,
    draftGapWarningDates,
    draftValidation,
    draftGapWarnings,
    commitErrorNotice,
    onAddDraftSlot,
    onDraftSlotChange,
    onDraftSlotStartTimeChange,
    onDraftSlotDurationChange,
    onDuplicateDraftSlot,
    onCopyDraftSlotToNextDay,
    onRemoveDraftSlot,
}: BookableSlotGenerationDraftReviewProps) => (
    <form action={commitAction} className="grid gap-4">
        <input type="hidden" name="schoolUuid" value={schoolUuid} />
        <input
            type="hidden"
            name="instructorUuid"
            value={selectedInstructorUuid}
        />
        <input type="hidden" name="payload" value={commitPayload} />

        <div className="rounded-2xl border p-4">
            <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                <div>
                    <h3 className="font-bold">Proponowane sloty</h3>
                    <p className="text-muted-foreground text-sm">
                        Możesz dodać slot ręcznie, usunąć propozycję albo
                        zmienić datę, godziny i długość przed zapisem.
                    </p>
                </div>
                <div className="grid gap-2 md:justify-items-end">
                    <p className="text-muted-foreground text-sm md:text-right">
                        {formatProposalCount(draftSlots.length)}
                        {existingSlotUuidsToDelete.length
                            ? ` · ${formatDeletedFreeSlotCount(
                                  existingSlotUuidsToDelete.length,
                              )} do usunięcia`
                            : ''}
                    </p>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={onAddDraftSlot}
                    >
                        <Plus className="size-4" aria-hidden="true" />
                        Dodaj slot
                    </Button>
                </div>
            </div>

            {draftSlots.length === 0 ? (
                <div className="mt-4 rounded-2xl border border-dashed px-4 py-6 text-sm text-muted-foreground">
                    Lista propozycji jest pusta. Dodaj slot ręcznie albo
                    wygeneruj podgląd ponownie z innymi ustawieniami.
                </div>
            ) : (
                <BookableSlotDraftAccordion
                    groups={draftGroups}
                    invalidDraftSlotIds={invalidDraftSlotIds}
                    draftGapWarningDates={draftGapWarningDates}
                    onDraftSlotChange={onDraftSlotChange}
                    onDraftSlotStartTimeChange={onDraftSlotStartTimeChange}
                    onDraftSlotDurationChange={onDraftSlotDurationChange}
                    onDuplicateDraftSlot={onDuplicateDraftSlot}
                    onCopyDraftSlotToNextDay={onCopyDraftSlotToNextDay}
                    onRemoveDraftSlot={onRemoveDraftSlot}
                />
            )}
        </div>

        <div className="grid gap-2">
            <Label htmlFor="bookable-slot-generation-note">
                Notatka dla slotów
            </Label>
            <Input
                id="bookable-slot-generation-note"
                name="note"
                placeholder="np. automatycznie wygenerowany tydzień"
            />
        </div>

        <div className="grid gap-3">
            <BookableSlotGenerationStatusMessages
                commitErrorNotice={commitErrorNotice}
                draftValidation={draftValidation}
                draftGapWarnings={draftGapWarnings}
                draftCount={draftSlots.length}
            />
        </div>

        <Button
            type="submit"
            disabled={
                commitPending ||
                draftSlots.length === 0 ||
                !draftValidation.isValid
            }
            className="w-full sm:w-auto"
        >
            {commitPending ? 'Zapisuję...' : 'Zapisz wygenerowane sloty'}
        </Button>
    </form>
);
