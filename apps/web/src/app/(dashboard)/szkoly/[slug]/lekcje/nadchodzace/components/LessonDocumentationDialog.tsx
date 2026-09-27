'use client';

import Link from 'next/link';

import {
    AlertCircle,
    FileText,
    FolderOpen,
    Pencil,
    Save,
    X,
} from 'lucide-react';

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

import { formatDate } from '@/lib/formatters/date';
import { schoolRoutes } from '@/lib/routes';

import {
    OfficialEntryActions,
    OfficialEntryEditPanel,
    OfficialEntryPanel,
    TeachingNoteEditPanel,
    TeachingNotePanel,
} from './lesson-documentation';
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

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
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
            <DialogContent className="max-h-[min(90vh,900px)] gap-3 overflow-y-auto p-4 sm:max-w-6xl">
                <DialogHeader>
                    <DialogTitle>Dokumentacja lekcji</DialogTitle>
                    <DialogDescription>
                        {documentation
                            ? `${documentation.lesson.studentName} · ${formatDate(
                                  documentation.lesson.date,
                              )} · ${documentation.lesson.startTime}-${documentation.lesson.endTime} · Kat. ${documentation.lesson.category}`
                            : 'Podgląd, podpis i edycja wpisu tej lekcji.'}
                    </DialogDescription>
                </DialogHeader>

                <div aria-live="polite" className="space-y-4">
                    {pending && (
                        <div className="bg-muted/40 flex items-center gap-2 rounded-md border p-4 text-sm">
                            <Spinner />
                            Pobieranie dokumentacji lekcji...
                        </div>
                    )}

                    {errorMessage && (
                        <div
                            role="alert"
                            className="text-danger-text rounded-md border border-red-600/30 bg-red-600/10 p-4 text-sm"
                        >
                            <div className="flex items-start gap-2">
                                <AlertCircle
                                    className="mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <p>{errorMessage}</p>
                            </div>
                        </div>
                    )}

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
                                    pending={actionPending || pending || saving}
                                    onInstructorSign={signAsInstructor}
                                    onStudentSign={confirmStudentSignature}
                                    onLock={lockOfficialEntry}
                                />
                            )}
                            {editMode && draft ? (
                                <>
                                    {officialEntryEditable ? (
                                        <OfficialEntryEditPanel
                                            entry={documentation.officialEntry}
                                            draft={draft.officialEntry}
                                            fieldErrors={fieldErrors}
                                            onChange={updateOfficialDraft}
                                        />
                                    ) : (
                                        <OfficialEntryPanel
                                            entry={documentation.officialEntry}
                                        />
                                    )}
                                    {documentation.permissions
                                        .canEditTeachingNote ? (
                                        <TeachingNoteEditPanel
                                            draft={draft.teachingNote}
                                            fieldErrors={fieldErrors}
                                            onChange={updateTeachingNoteDraft}
                                        />
                                    ) : (
                                        <TeachingNotePanel
                                            note={documentation.teachingNote}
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
                            {documentation && (
                                <Button
                                    asChild
                                    variant="outline"
                                    icon={FolderOpen}
                                >
                                    <Link
                                        href={schoolRoutes.lessonDocumentation.format(
                                            { schoolSlug, lessonUuid },
                                        )}
                                    >
                                        Historia, korekty i wydruk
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
    );
};
