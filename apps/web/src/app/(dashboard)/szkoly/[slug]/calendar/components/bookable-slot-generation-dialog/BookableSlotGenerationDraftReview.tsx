'use client';

import { Plus } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { NoticeBox } from '@/components/NoticeBox';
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
    formatBookableSlotDraftSummary,
    type BookableSlotCommitErrorNotice,
} from './bookable-slot-generation-dialog-utils';

interface BookableSlotGenerationDraftReviewProps {
    schoolSlug: string;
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
    onDraftSlotStartTimeChange: (
        slot: BookableSlotDraft,
        value: string,
    ) => void;
    onDraftSlotDurationChange: (slot: BookableSlotDraft, value: string) => void;
    onDuplicateDraftSlot: (slot: BookableSlotDraft) => void;
    onCopyDraftSlotToNextDay: (slot: BookableSlotDraft) => void;
    onRemoveDraftSlot: (id: string) => void;
}

export const BookableSlotGenerationDraftReview = ({
    schoolSlug,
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
        <input type="hidden" name="schoolSlug" value={schoolSlug} />
        <input
            type="hidden"
            name="instructorUuid"
            value={selectedInstructorUuid}
        />
        <input type="hidden" name="payload" value={commitPayload} />

        <div className="rounded-lg border p-4">
            <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                <div>
                    <Heading level={3}>Proponowane terminy</Heading>
                    <p className="text-muted-foreground text-sm">
                        Możesz dodać termin ręcznie, usunąć propozycję albo
                        zmienić datę, godziny i długość przed zapisem.
                    </p>
                </div>
                <div className="grid gap-2 md:justify-items-end">
                    <p className="text-muted-foreground text-sm md:text-right">
                        {formatBookableSlotDraftSummary(
                            draftSlots.length,
                            existingSlotUuidsToDelete.length,
                        )}
                    </p>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        icon={Plus}
                        onClick={onAddDraftSlot}
                    >
                        Dodaj wolny termin
                    </Button>
                </div>
            </div>

            {draftSlots.length === 0 ? (
                <NoticeBox
                    variant="info"
                    size="sm"
                    className="mt-4"
                    title="Podgląd nie ma propozycji w tym zakresie"
                    description="Dni poniżej mówią, dlaczego nie dostały terminów. Możesz dodać termin ręcznie albo wygenerować podgląd z innymi datami lub długością."
                />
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
                Notatka dla terminów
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
            {commitPending ? 'Zapisuję...' : 'Zapisz wygenerowane terminy'}
        </Button>
    </form>
);
