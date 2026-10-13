'use client';

import Link from 'next/link';

import { FileText, FolderOpen, Pencil, Save, X } from 'lucide-react';

import { ErrorBox } from '@/components/ErrorBox';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';

import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import { formatDate, formatHourMinute } from '@/lib/formatters/date';
import { schoolRoutes } from '@/lib/routes';

import { withLessonReturn } from '../../lib/lesson-return';
import { useLessonReturnHref } from '../../lib/use-lesson-return-href';
import {
    OfficialEntryActions,
    OfficialEntryEditPanel,
    OfficialEntryPanel,
    TeachingNoteEditPanel,
    TeachingNotePanel,
} from './lesson-documentation';
import { getDocumentationPageLinkLabel } from './lesson-documentation/documentation-page-link';
import { useLessonDocumentationDialog } from './use-lesson-documentation-dialog';

interface LessonDocumentationDialogProps {
    schoolSlug: string;
    lessonUuid: string;
    triggerClassName?: string;
}

export const LessonDocumentationDialog = ({
    schoolSlug,
    lessonUuid,
    triggerClassName,
}: LessonDocumentationDialogProps) => {
    const returnHref = useLessonReturnHref();
    const {
        open,
        pending,
        saving,
        actionPending,
        documentation,
        draft,
        editMode,
        fieldErrors,
        errorMessage,
        successMessage,
        officialEntryEditable,
        canEdit,
        dirty,
        loadDocumentation,
        handleOpenChange,
        startEditing,
        cancelEditing,
        updateOfficialDraft,
        updateTeachingNoteDraft,
        saveDocumentation,
        signAsInstructor,
        confirmStudentSignature,
        lockOfficialEntry,
    } = useLessonDocumentationDialog(schoolSlug, lessonUuid);
    const { confirmDiscard, discardDialog } = useUnsavedChangesGuard(dirty);
    const documentationPageLinkLabel = documentation
        ? getDocumentationPageLinkLabel(documentation.permissions)
        : null;

    return (
        <>
            {discardDialog}
            <Dialog
                open={open}
                onOpenChange={(nextOpen) =>
                    nextOpen
                        ? handleOpenChange(true)
                        : confirmDiscard(() => handleOpenChange(false))
                }
            >
                <DialogTrigger asChild>
                    <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        icon={FileText}
                        className={triggerClassName}
                    >
                        Dokumentacja
                    </Button>
                </DialogTrigger>
                {/* Only the body scrolls: the title stays above the fields and the save
                    buttons below them, so a phone never scrolls away from either. */}
                <DialogContent className="flex max-h-[min(90vh,900px)] flex-col gap-3 overflow-y-hidden p-4 sm:max-w-6xl">
                    <DialogHeader>
                        <DialogTitle>Dokumentacja lekcji</DialogTitle>
                        <DialogDescription>
                            {documentation
                                ? `${documentation.lesson.studentName} · ${formatDate(
                                      documentation.lesson.date,
                                  )} · ${formatHourMinute(documentation.lesson.startTime)}-${formatHourMinute(documentation.lesson.endTime)} · Kat. ${documentation.lesson.category}`
                                : 'Podgląd, podpis i edycja wpisu tej lekcji.'}
                        </DialogDescription>
                    </DialogHeader>

                    <div
                        aria-live="polite"
                        className="-mx-4 min-h-0 flex-1 space-y-4 overflow-y-auto px-4"
                    >
                        {pending && (
                            <div className="bg-muted/40 flex items-center gap-2 rounded-md border p-4 text-sm">
                                <Spinner />
                                Pobieranie dokumentacji lekcji...
                            </div>
                        )}

                        {errorMessage && <ErrorBox>{errorMessage}</ErrorBox>}

                        {successMessage && (
                            <div
                                role="status"
                                className="rounded-md border border-green-600/30 bg-green-600/10 p-4 text-sm"
                            >
                                {successMessage}
                            </div>
                        )}

                        {documentation && (
                            <>
                                {!editMode && (
                                    <OfficialEntryActions
                                        entry={documentation.officialEntry}
                                        permissions={documentation.permissions}
                                        pending={
                                            actionPending || pending || saving
                                        }
                                        onInstructorSign={signAsInstructor}
                                        onStudentSign={confirmStudentSignature}
                                        onLock={lockOfficialEntry}
                                    />
                                )}
                                {editMode && draft ? (
                                    <>
                                        {officialEntryEditable ? (
                                            <OfficialEntryEditPanel
                                                entry={
                                                    documentation.officialEntry
                                                }
                                                draft={draft.officialEntry}
                                                fieldErrors={fieldErrors}
                                                onChange={updateOfficialDraft}
                                            />
                                        ) : (
                                            <OfficialEntryPanel
                                                entry={
                                                    documentation.officialEntry
                                                }
                                            />
                                        )}
                                        {documentation.permissions
                                            .canEditTeachingNote ? (
                                            <TeachingNoteEditPanel
                                                draft={draft.teachingNote}
                                                fieldErrors={fieldErrors}
                                                onChange={
                                                    updateTeachingNoteDraft
                                                }
                                            />
                                        ) : (
                                            <TeachingNotePanel
                                                note={
                                                    documentation.teachingNote
                                                }
                                            />
                                        )}
                                    </>
                                ) : (
                                    <>
                                        <OfficialEntryPanel
                                            entry={documentation.officialEntry}
                                        />
                                        <TeachingNotePanel
                                            note={documentation.teachingNote}
                                        />
                                    </>
                                )}
                            </>
                        )}
                    </div>

                    <DialogFooter showCloseButton={!editMode}>
                        {editMode ? (
                            <>
                                <Button
                                    type="button"
                                    variant="outline"
                                    icon={X}
                                    disabled={saving || actionPending}
                                    onClick={cancelEditing}
                                >
                                    Anuluj
                                </Button>
                                <Button
                                    type="button"
                                    icon={Save}
                                    loading={saving}
                                    disabled={actionPending}
                                    onClick={saveDocumentation}
                                >
                                    Zapisz dokumentację
                                </Button>
                            </>
                        ) : (
                            <>
                                {documentationPageLinkLabel && (
                                    <Button
                                        asChild
                                        variant="outline"
                                        icon={FolderOpen}
                                    >
                                        <Link
                                            href={withLessonReturn(
                                                schoolRoutes.lessonDocumentation.format(
                                                    { schoolSlug, lessonUuid },
                                                ),
                                                returnHref,
                                            )}
                                        >
                                            {documentationPageLinkLabel}
                                        </Link>
                                    </Button>
                                )}
                                {(documentation || errorMessage) && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        disabled={
                                            pending || saving || actionPending
                                        }
                                        onClick={loadDocumentation}
                                    >
                                        Odśwież
                                    </Button>
                                )}
                                {canEdit && (
                                    <Button
                                        type="button"
                                        icon={Pencil}
                                        disabled={
                                            pending || saving || actionPending
                                        }
                                        onClick={startEditing}
                                    >
                                        Edytuj
                                    </Button>
                                )}
                            </>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
};
