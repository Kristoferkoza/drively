'use client';

import { useState, useTransition } from 'react';

import { AlertCircle, FileText, Pencil, Save, X } from 'lucide-react';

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
import { lessonDocumentationUpdatePayloadSchema } from '@/lib/lesson/documentation-schemas';
import { type LessonDocumentation } from '@/lib/lesson/documentation-schemas';

import {
    getLessonDocumentationAction,
    updateLessonDocumentationAction,
    type LessonDocumentationActionResult,
    type LessonDocumentationMutationResult,
} from '../../lib/actions';
import {
    PermissionSummary,
    OfficialEntryEditPanel,
    OfficialEntryPanel,
    TeachingNoteEditPanel,
    TeachingNotePanel,
} from './lesson-documentation';
import {
    buildUpdatePayload,
    createDraft,
    getUpdatedOfficialDraft,
    getUpdatedTeachingNoteDraft,
    getZodFieldErrors,
    type FieldErrors,
    type LessonDocumentationDraft,
    type LessonOfficialEntryDraft,
    type LessonTeachingNoteDraft,
} from './lesson-documentation/lesson-documentation-draft';

interface LessonDocumentationDialogProps {
    schoolUuid: string;
    lessonUuid: string;
    triggerClassName?: string;
}

export const LessonDocumentationDialog = ({
    schoolUuid,
    lessonUuid,
    triggerClassName,
}: LessonDocumentationDialogProps) => {
    const [open, setOpen] = useState(false);
    const [pending, startTransition] = useTransition();
    const [saving, startSaveTransition] = useTransition();
    const [documentation, setDocumentation] = useState<LessonDocumentation | null>(
        null,
    );
    const [draft, setDraft] = useState<LessonDocumentationDraft | null>(null);
    const [editMode, setEditMode] = useState(false);
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>(
        () => new Map(),
    );
    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    const canEdit = Boolean(
        documentation &&
            (documentation.permissions.canEditOfficialEntry ||
                documentation.permissions.canEditTeachingNote),
    );

    const loadDocumentation = () => {
        setErrorMessage('');
        setSuccessMessage('');
        startTransition(async () => {
            const result: LessonDocumentationActionResult =
                await getLessonDocumentationAction({ schoolUuid, lessonUuid });

            if (result.success) {
                setDocumentation(result.data);
                setDraft(createDraft(result.data));
                setEditMode(false);
                setFieldErrors(new Map());
                return;
            }

            setDocumentation(null);
            setDraft(null);
            setEditMode(false);
            setErrorMessage(result.message);
        });
    };

    const handleOpenChange = (nextOpen: boolean) => {
        setOpen(nextOpen);
        if (nextOpen && !documentation) {
            loadDocumentation();
        }
    };

    const startEditing = () => {
        if (!documentation) return;
        setDraft(createDraft(documentation));
        setFieldErrors(new Map());
        setErrorMessage('');
        setSuccessMessage('');
        setEditMode(true);
    };

    const cancelEditing = () => {
        if (documentation) setDraft(createDraft(documentation));
        setFieldErrors(new Map());
        setErrorMessage('');
        setEditMode(false);
    };

    const updateOfficialDraft = (
        field: keyof LessonOfficialEntryDraft,
        value: string,
    ) => {
        setDraft((current) =>
            current
                ? {
                      ...current,
                      officialEntry: getUpdatedOfficialDraft(
                          current.officialEntry,
                          field,
                          value,
                      ),
                  }
                : current,
        );
    };

    const updateTeachingNoteDraft = (
        field: keyof LessonTeachingNoteDraft,
        value: string,
    ) => {
        setDraft((current) =>
            current
                ? {
                      ...current,
                      teachingNote: getUpdatedTeachingNoteDraft(
                          current.teachingNote,
                          field,
                          value,
                      ),
                  }
                : current,
        );
    };

    const saveDocumentation = () => {
        if (!documentation || !draft) return;

        setErrorMessage('');
        setSuccessMessage('');
        const payload = buildUpdatePayload(documentation, draft);
        const parsed = lessonDocumentationUpdatePayloadSchema.safeParse(payload);
        if (!parsed.success) {
            setFieldErrors(getZodFieldErrors(parsed));
            setErrorMessage('Popraw oznaczone pola dokumentacji.');
            return;
        }

        setFieldErrors(new Map());
        startSaveTransition(async () => {
            const result: LessonDocumentationMutationResult =
                await updateLessonDocumentationAction({
                    schoolUuid,
                    lessonUuid,
                    payload: parsed.data,
                });

            if (result.success) {
                setDocumentation(result.data);
                setDraft(createDraft(result.data));
                setEditMode(false);
                setSuccessMessage(result.message);
                return;
            }

            setErrorMessage(result.message);
        });
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    className={triggerClassName}
                >
                    <FileText className="size-4" aria-hidden="true" />
                    Dokumentacja
                </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[min(90vh,900px)] overflow-y-auto sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>Dokumentacja lekcji</DialogTitle>
                    <DialogDescription>
                        Podgląd i robocza edycja oficjalnego wpisu oraz notatki
                        instruktorskiej, jeśli Twoja rola ma do nich dostęp.
                    </DialogDescription>
                </DialogHeader>

                <div aria-live="polite" className="space-y-5">
                    {pending ? (
                        <div className="flex items-center gap-2 rounded-md border bg-muted/40 p-4 text-sm">
                            <Spinner />
                            Pobieranie dokumentacji lekcji...
                        </div>
                    ) : null}

                    {errorMessage ? (
                        <div
                            role="alert"
                            className="rounded-md border border-red-600/30 bg-red-600/10 p-4 text-sm text-danger-text"
                        >
                            <div className="flex items-start gap-2">
                                <AlertCircle
                                    className="mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <p>{errorMessage}</p>
                            </div>
                        </div>
                    ) : null}

                    {successMessage ? (
                        <div
                            role="status"
                            className="rounded-md border border-green-600/30 bg-green-600/10 p-4 text-sm"
                        >
                            {successMessage}
                        </div>
                    ) : null}

                    {documentation ? (
                        <>
                            <div className="rounded-md border bg-card p-3">
                                <p className="text-sm font-bold">
                                    {documentation.lesson.studentName}
                                </p>
                                <p className="text-muted-foreground mt-1 text-xs">
                                    {formatDate(documentation.lesson.date)} ·{' '}
                                    {documentation.lesson.startTime}–
                                    {documentation.lesson.endTime} · Kat.{' '}
                                    {documentation.lesson.category}
                                </p>
                            </div>
                            <PermissionSummary documentation={documentation} />
                            {editMode && draft ? (
                                <>
                                    {documentation.permissions
                                        .canEditOfficialEntry ? (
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
                                    {documentation.permissions.canEditTeachingNote ? (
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
                    ) : null}
                </div>

                <DialogFooter showCloseButton={!editMode}>
                    {editMode ? (
                        <>
                            <Button
                                type="button"
                                variant="outline"
                                disabled={saving}
                                onClick={cancelEditing}
                            >
                                <X className="size-4" aria-hidden="true" />
                                Anuluj
                            </Button>
                            <Button
                                type="button"
                                disabled={saving}
                                onClick={saveDocumentation}
                            >
                                {saving ? (
                                    <Spinner />
                                ) : (
                                    <Save
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                )}
                                Zapisz dokumentację
                            </Button>
                        </>
                    ) : (
                        <>
                            {documentation || errorMessage ? (
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={pending || saving}
                                    onClick={loadDocumentation}
                                >
                                    Odśwież
                                </Button>
                            ) : null}
                            {canEdit ? (
                                <Button
                                    type="button"
                                    disabled={pending || saving}
                                    onClick={startEditing}
                                >
                                    <Pencil className="size-4" aria-hidden="true" />
                                    Edytuj
                                </Button>
                            ) : null}
                        </>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
