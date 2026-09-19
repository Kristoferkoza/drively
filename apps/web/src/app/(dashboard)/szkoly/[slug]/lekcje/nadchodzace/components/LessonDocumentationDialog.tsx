'use client';

import { useState, useTransition } from 'react';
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
import {
    lessonDocumentationUpdatePayloadSchema,
    type LessonDocumentation,
} from '@/lib/lesson/schemas/documentation';
import { schoolRoutes } from '@/lib/routes';

import {
    confirmLessonDocumentationStudentSignatureAction,
    getLessonDocumentationAction,
    lockLessonDocumentationAction,
    signLessonDocumentationAsInstructorAction,
    updateLessonDocumentationAction,
} from '../../lib/actions';
import type {
    LessonDocumentationActionResult,
    LessonDocumentationMutationResult,
} from '../../lib/types';
import {
    OfficialEntryActions,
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
    schoolSlug: string;
    lessonUuid: string;
    triggerClassName?: string;
}

export const LessonDocumentationDialog = ({
    schoolSlug,
    lessonUuid,
    triggerClassName,
}: LessonDocumentationDialogProps) => {
    const [open, setOpen] = useState(false);
    const [pending, startTransition] = useTransition();
    const [saving, startSaveTransition] = useTransition();
    const [actionPending, startActionTransition] = useTransition();
    const [documentation, setDocumentation] =
        useState<LessonDocumentation | null>(null);
    const [draft, setDraft] = useState<LessonDocumentationDraft | null>(null);
    const [editMode, setEditMode] = useState(false);
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>(
        () => new Map(),
    );
    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    const officialEntryEditable = Boolean(
        documentation?.officialEntry &&
        documentation.permissions.canEditOfficialEntry &&
        !documentation.officialEntry.instructorSignedAt &&
        !documentation.officialEntry.studentSignedAt &&
        !documentation.officialEntry.lockedAt &&
        documentation.officialEntry.status !== 'signed' &&
        documentation.officialEntry.status !== 'locked',
    );
    const canEdit = Boolean(
        documentation &&
        (officialEntryEditable ||
            documentation.permissions.canEditTeachingNote),
    );

    const loadDocumentation = () => {
        setErrorMessage('');
        setSuccessMessage('');
        startTransition(async () => {
            const result: LessonDocumentationActionResult =
                await getLessonDocumentationAction({ schoolSlug, lessonUuid });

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

        if (!nextOpen) {
            setDraft(documentation ? createDraft(documentation) : null);
            setEditMode(false);
            setFieldErrors(new Map());
            setErrorMessage('');
            setSuccessMessage('');
            return;
        }

        loadDocumentation();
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
        const parsed =
            lessonDocumentationUpdatePayloadSchema.safeParse(payload);
        if (!parsed.success) {
            setFieldErrors(getZodFieldErrors(parsed));
            setErrorMessage('Popraw oznaczone pola dokumentacji.');
            return;
        }

        setFieldErrors(new Map());
        startSaveTransition(async () => {
            const result: LessonDocumentationMutationResult =
                await updateLessonDocumentationAction({
                    schoolSlug,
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

    const runOfficialEntryAction = (
        action: () => Promise<LessonDocumentationMutationResult>,
    ) => {
        setErrorMessage('');
        setSuccessMessage('');
        setFieldErrors(new Map());
        startActionTransition(async () => {
            const result = await action();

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

    const signAsInstructor = () => {
        runOfficialEntryAction(() =>
            signLessonDocumentationAsInstructorAction({
                schoolSlug,
                lessonUuid,
                payload: { signatureMethod: 'session_confirmation' },
            }),
        );
    };

    const confirmStudentSignature = () => {
        runOfficialEntryAction(() =>
            confirmLessonDocumentationStudentSignatureAction({
                schoolSlug,
                lessonUuid,
                payload: { signatureMethod: 'paper' },
            }),
        );
    };

    const lockOfficialEntry = () => {
        runOfficialEntryAction(() =>
            lockLessonDocumentationAction({ schoolSlug, lessonUuid }),
        );
    };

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
