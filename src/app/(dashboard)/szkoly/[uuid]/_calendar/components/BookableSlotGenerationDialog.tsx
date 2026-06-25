'use client';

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
} from '../../lib/calendar-schemas';
import { BookableSlotGenerationDiagnosticsPanel } from './bookable-slot-generation-dialog/BookableSlotGenerationDiagnosticsPanel';
import { BookableSlotGenerationDraftReview } from './bookable-slot-generation-dialog/BookableSlotGenerationDraftReview';
import { BookableSlotGenerationSettingsForm } from './bookable-slot-generation-dialog/BookableSlotGenerationSettingsForm';
import { useBookableSlotGenerationDialog } from './bookable-slot-generation-dialog/useBookableSlotGenerationDialog';

interface BookableSlotGenerationDialogProps {
    schoolUuid: string;
    selectedInstructorUuid?: string;
    selectedDateFrom: string;
    selectedDateTo: string;
    instructors: SchoolCalendarInstructor[];
    calendarEvents: SchoolCalendarEvent[];
}

export const BookableSlotGenerationDialog = ({
    schoolUuid,
    selectedInstructorUuid,
    selectedDateFrom,
    selectedDateTo,
    instructors,
    calendarEvents,
}: BookableSlotGenerationDialogProps) => {
    const dialog = useBookableSlotGenerationDialog({
        schoolUuid,
        selectedInstructorUuid,
        selectedDateFrom,
        selectedDateTo,
        instructors,
        calendarEvents,
    });

    return (
        <Dialog open={dialog.open} onOpenChange={dialog.setOpen}>
            <Button
                type="button"
                variant="outline"
                onClick={() => dialog.setOpen(true)}
                disabled={!dialog.hasInstructorContext}
            >
                <CalendarPlus className="size-4" aria-hidden="true" />
                Wygeneruj sloty
            </Button>

            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
                <DialogHeader>
                    <DialogTitle>Wygeneruj sloty rezerwacyjne</DialogTitle>
                    <DialogDescription>
                        Wygeneruj propozycję slotów dla wybranego zakresu dat,
                        sprawdź ją i zapisz dopiero po ewentualnych zmianach.
                    </DialogDescription>
                </DialogHeader>

                {dialog.hasInstructorContext ? (
                    <div className="grid gap-5">
                        <div className="bg-muted/40 rounded-2xl border px-4 py-3 text-sm">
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
                            schoolUuid={schoolUuid}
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
                            <BookableSlotGenerationDiagnosticsPanel
                                preview={dialog.visiblePreview}
                            />
                        )}

                        {dialog.visiblePreview && (
                            <BookableSlotGenerationDraftReview
                                schoolUuid={schoolUuid}
                                selectedInstructorUuid={selectedInstructorUuid}
                                commitAction={dialog.commitAction}
                                commitPending={dialog.commitPending}
                                commitPayload={dialog.commitPayload}
                                draftSlots={dialog.draftSlots}
                                draftGroups={dialog.draftGroups}
                                existingSlotUuidsToDelete={
                                    dialog.existingSlotUuidsToDelete
                                }
                                invalidDraftSlotIds={dialog.invalidDraftSlotIds}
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
                                onDuplicateDraftSlot={dialog.duplicateDraftSlot}
                                onCopyDraftSlotToNextDay={
                                    dialog.copyDraftSlotToNextDay
                                }
                                onRemoveDraftSlot={dialog.removeDraftSlot}
                            />
                        )}
                    </div>
                ) : (
                    <div className="rounded-2xl border border-yellow-500/30 bg-yellow-500/12 px-4 py-3 text-sm text-yellow-700 dark:text-yellow-300">
                        Wybierz instruktora w filtrze kalendarza, żeby
                        wygenerować sloty dla jego grafiku.
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
};
