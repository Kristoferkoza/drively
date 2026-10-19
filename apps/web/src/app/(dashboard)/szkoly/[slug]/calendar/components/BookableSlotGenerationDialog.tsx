'use client';

import { useEffect, useRef } from 'react';

import { CalendarPlus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

import type {
    SchoolCalendarEvent,
    SchoolCalendarInstructor,
} from '../../lib/schemas/calendar';
import { BookableSlotGenerationDiagnosticsPanel } from './bookable-slot-generation-dialog/BookableSlotGenerationDiagnosticsPanel';
import { BookableSlotGenerationDraftReview } from './bookable-slot-generation-dialog/BookableSlotGenerationDraftReview';
import { BookableSlotGenerationSettingsForm } from './bookable-slot-generation-dialog/BookableSlotGenerationSettingsForm';
import { useBookableSlotGenerationDialog } from './bookable-slot-generation-dialog/use-bookable-slot-generation-dialog';

interface BookableSlotGenerationDialogProps {
    schoolSlug: string;
    selectedInstructorUuid?: string;
    selectedDateFrom: string;
    selectedDateTo: string;
    instructors: SchoolCalendarInstructor[];
    calendarEvents: SchoolCalendarEvent[];
}

export const BookableSlotGenerationDialog = ({
    schoolSlug,
    selectedInstructorUuid,
    selectedDateFrom,
    selectedDateTo,
    instructors,
    calendarEvents,
}: BookableSlotGenerationDialogProps) => {
    const dialog = useBookableSlotGenerationDialog({
        schoolSlug,
        selectedInstructorUuid,
        selectedDateFrom,
        selectedDateTo,
        instructors,
        calendarEvents,
    });
    const resultRef = useRef<HTMLDivElement>(null);
    const preview = dialog.visiblePreview;

    // A fresh preview lands below a long form on a phone: bring the result to the eye.
    useEffect(() => {
        if (preview) resultRef.current?.scrollIntoView({ block: 'start' });
    }, [preview]);

    return (
        <Dialog open={dialog.open} onOpenChange={dialog.setOpen}>
            <Button
                type="button"
                variant="outline"
                icon={CalendarPlus}
                onClick={() => dialog.setOpen(true)}
                disabled={!dialog.hasInstructorContext}
            >
                Wygeneruj wolne terminy
            </Button>

            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
                <DialogHeader>
                    <DialogTitle>Wygeneruj wolne terminy</DialogTitle>
                    <DialogDescription>
                        Wygeneruj propozycję terminów dla wybranego zakresu dat,
                        sprawdź ją i zapisz dopiero po ewentualnych zmianach.
                    </DialogDescription>
                </DialogHeader>

                {dialog.hasInstructorContext ? (
                    <div className="grid gap-5">
                        <div className="bg-muted/40 rounded-lg border px-4 py-3 text-sm">
                            <p className="font-bold">Instruktor</p>
                            <p>{dialog.instructorName}</p>
                            <p className="text-muted-foreground">
                                Generator pracuje na instruktorze aktualnie
                                wybranym w filtrze kalendarza. Domyślna długość
                                podpowiada preferencję instruktora:{' '}
                                {dialog.selectedInstructorPreferredDuration}{' '}
                                min.
                            </p>
                        </div>

                        <BookableSlotGenerationSettingsForm
                            schoolSlug={schoolSlug}
                            selectedInstructorUuid={selectedInstructorUuid}
                            dateFrom={dialog.dateFrom}
                            dateTo={dialog.dateTo}
                            preferredDurationMinutes={
                                dialog.preferredDurationMinutes
                            }
                            replaceExistingFreeSlots={
                                dialog.replaceExistingFreeSlots
                            }
                            previewPending={dialog.previewPending}
                            previewAction={dialog.previewAction}
                            onDateRangeChange={dialog.updateDateRange}
                            onPreferredDurationChange={
                                dialog.updatePreferredDurationMinutes
                            }
                            onReplaceExistingFreeSlotsChange={
                                dialog.updateReplaceExistingFreeSlots
                            }
                            onPreviewSubmit={dialog.resetPreviewBeforeSubmit}
                        />

                        {dialog.visiblePreview &&
                            dialog.previewState.message && (
                                <p
                                    className="text-muted-foreground text-sm"
                                    aria-live="polite"
                                >
                                    {dialog.previewState.message}
                                </p>
                            )}

                        {dialog.visiblePreview && (
                            <div ref={resultRef} className="scroll-mt-4">
                                <BookableSlotGenerationDraftReview
                                    schoolSlug={schoolSlug}
                                    selectedInstructorUuid={
                                        selectedInstructorUuid
                                    }
                                    commitAction={dialog.commitAction}
                                    commitPending={dialog.commitPending}
                                    commitPayload={dialog.commitPayload}
                                    draftSlots={dialog.draftSlots}
                                    draftGroups={dialog.draftGroups}
                                    existingSlotUuidsToDelete={
                                        dialog.existingSlotUuidsToDelete
                                    }
                                    invalidDraftSlotIds={
                                        dialog.invalidDraftSlotIds
                                    }
                                    draftGapWarningDates={
                                        dialog.draftGapWarningDates
                                    }
                                    draftValidation={dialog.draftValidation}
                                    draftGapWarnings={dialog.draftGapWarnings}
                                    commitErrorNotice={dialog.commitErrorNotice}
                                    onAddDraftSlot={dialog.addDraftSlot}
                                    onDraftSlotChange={dialog.updateDraftSlot}
                                    onDraftSlotStartTimeChange={
                                        dialog.updateDraftSlotStartTime
                                    }
                                    onDraftSlotDurationChange={
                                        dialog.updateDraftSlotDuration
                                    }
                                    onDuplicateDraftSlot={
                                        dialog.duplicateDraftSlot
                                    }
                                    onCopyDraftSlotToNextDay={
                                        dialog.copyDraftSlotToNextDay
                                    }
                                    onRemoveDraftSlot={dialog.removeDraftSlot}
                                />
                            </div>
                        )}

                        {dialog.visiblePreview && (
                            <BookableSlotGenerationDiagnosticsPanel
                                preview={dialog.visiblePreview}
                            />
                        )}
                    </div>
                ) : (
                    <div className="text-warning-text rounded-lg border border-yellow-500/30 bg-yellow-500/12 px-4 py-3 text-sm">
                        Wybierz instruktora w filtrze kalendarza, żeby
                        wygenerować wolne terminy dla jego grafiku.
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
};
