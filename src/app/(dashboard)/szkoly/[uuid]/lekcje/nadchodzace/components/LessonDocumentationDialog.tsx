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
import {
    lessonDocumentationUpdatePayloadSchema,
    type LessonDocumentation,
    type LessonDocumentationAuditLogResponse,
    type LessonDocumentationExportPayload,
    type LessonEntryAmendmentCreatePayload,
    type LessonEntryAmendmentListResponse,
    type LessonEntryAmendmentResolutionPayload,
} from '@/lib/lesson/documentation-schemas';

import {
    approveLessonDocumentationAmendmentAction,
    confirmLessonDocumentationStudentSignatureAction,
    getLessonDocumentationAction,
    getLessonDocumentationAmendmentsAction,
    getLessonDocumentationAuditLogAction,
    getLessonDocumentationExportPayloadAction,
    lockLessonDocumentationAction,
    rejectLessonDocumentationAmendmentAction,
    requestLessonDocumentationAmendmentAction,
    signLessonDocumentationAsInstructorAction,
    updateLessonDocumentationAction,
    type LessonDocumentationActionResult,
    type LessonDocumentationMutationResult,
} from '../../lib/actions';
import {
    LessonDocumentationAmendmentsPanel,
    LessonDocumentationAuditLogPanel,
    LessonDocumentationExportPanel,
    OfficialEntryActions,
    OfficialEntryEditPanel,
    OfficialEntryPanel,
    PermissionSummary,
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
    const [actionPending, startActionTransition] = useTransition();
    const [documentation, setDocumentation] =
        useState<LessonDocumentation | null>(null);
    const [auditLog, setAuditLog] =
        useState<LessonDocumentationAuditLogResponse | null>(null);
    const [amendments, setAmendments] =
        useState<LessonEntryAmendmentListResponse | null>(null);
    const [exportPayload, setExportPayload] =
        useState<LessonDocumentationExportPayload | null>(null);
    const [draft, setDraft] = useState<LessonDocumentationDraft | null>(null);
    const [editMode, setEditMode] = useState(false);
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>(
        () => new Map(),
    );
    const [errorMessage, setErrorMessage] = useState('');
    const [auditErrorMessage, setAuditErrorMessage] = useState('');
    const [amendmentErrorMessage, setAmendmentErrorMessage] = useState('');
    const [exportErrorMessage, setExportErrorMessage] = useState('');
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

    const loadAuditLog = async () => {
        setAuditErrorMessage('');
        const result = await getLessonDocumentationAuditLogAction({
            schoolUuid,
            lessonUuid,
        });

        if (result.success) {
            setAuditLog(result.data);
            return;
        }

        setAuditLog(null);
        setAuditErrorMessage(result.message);
    };

    const loadAmendments = async () => {
        setAmendmentErrorMessage('');
        const result = await getLessonDocumentationAmendmentsAction({
            schoolUuid,
            lessonUuid,
        });

        if (result.success) {
            setAmendments(result.data);
            return;
        }

        setAmendments(null);
        setAmendmentErrorMessage(result.message);
    };

    const prepareExportPayload = () => {
        setExportErrorMessage('');
        setSuccessMessage('');
        startActionTransition(async () => {
            const result = await getLessonDocumentationExportPayloadAction({
                schoolUuid,
                lessonUuid,
            });

            if (result.success) {
                setExportPayload(result.data);
                setSuccessMessage('Payload eksportu został przygotowany.');
                await loadAuditLog();
                return;
            }

            setExportPayload(null);
            setExportErrorMessage(result.message);
        });
    };

    const loadDocumentation = () => {
        setErrorMessage('');
        setSuccessMessage('');
        setAuditErrorMessage('');
        setAmendmentErrorMessage('');
        setExportErrorMessage('');
        setExportPayload(null);
        startTransition(async () => {
            const result: LessonDocumentationActionResult =
                await getLessonDocumentationAction({ schoolUuid, lessonUuid });

            if (result.success) {
                setDocumentation(result.data);
                setDraft(createDraft(result.data));
                setEditMode(false);
                setFieldErrors(new Map());
                await loadAuditLog();
                await loadAmendments();
                return;
            }

            setDocumentation(null);
            setAuditLog(null);
            setAmendments(null);
            setExportPayload(null);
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
                    schoolUuid,
                    lessonUuid,
                    payload: parsed.data,
                });

            if (result.success) {
                setDocumentation(result.data);
                setDraft(createDraft(result.data));
                setEditMode(false);
                setSuccessMessage(result.message);
                setExportPayload(null);
                await loadAuditLog();
                await loadAmendments();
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
                setExportPayload(null);
                await loadAuditLog();
                await loadAmendments();
                return;
            }

            setErrorMessage(result.message);
        });
    };

    const requestAmendment = (payload: LessonEntryAmendmentCreatePayload) => {
        setErrorMessage('');
        setSuccessMessage('');
        setFieldErrors(new Map());
        startActionTransition(async () => {
            const result = await requestLessonDocumentationAmendmentAction({
                schoolUuid,
                lessonUuid,
                payload,
            });

            if (result.success) {
                setSuccessMessage(result.message);
                setExportPayload(null);
                await loadAmendments();
                await loadAuditLog();
                return;
            }

            setErrorMessage(result.message);
        });
    };

    const refreshDocumentationSnapshot = async () => {
        const result: LessonDocumentationActionResult =
            await getLessonDocumentationAction({ schoolUuid, lessonUuid });

        if (result.success) {
            setDocumentation(result.data);
            setDraft(createDraft(result.data));
            setFieldErrors(new Map());
            setExportPayload(null);
            return;
        }

        setErrorMessage(result.message);
    };

    const resolveAmendment = (
        amendmentUuid: string,
        payload: LessonEntryAmendmentResolutionPayload,
        resolver: typeof approveLessonDocumentationAmendmentAction,
    ) => {
        setErrorMessage('');
        setSuccessMessage('');
        setFieldErrors(new Map());
        startActionTransition(async () => {
            const result = await resolver({
                schoolUuid,
                lessonUuid,
                amendmentUuid,
                payload,
            });

            if (result.success) {
                setSuccessMessage(result.message);
                await refreshDocumentationSnapshot();
                await loadAmendments();
                await loadAuditLog();
                return;
            }

            setErrorMessage(result.message);
        });
    };

    const approveAmendment = (
        amendmentUuid: string,
        payload: LessonEntryAmendmentResolutionPayload,
    ) => {
        resolveAmendment(
            amendmentUuid,
            payload,
            approveLessonDocumentationAmendmentAction,
        );
    };

    const rejectAmendment = (
        amendmentUuid: string,
        payload: LessonEntryAmendmentResolutionPayload,
    ) => {
        resolveAmendment(
            amendmentUuid,
            payload,
            rejectLessonDocumentationAmendmentAction,
        );
    };

    const signAsInstructor = () => {
        runOfficialEntryAction(() =>
            signLessonDocumentationAsInstructorAction({
                schoolUuid,
                lessonUuid,
                payload: { signatureMethod: 'session_confirmation' },
            }),
        );
    };

    const confirmStudentSignature = () => {
        runOfficialEntryAction(() =>
            confirmLessonDocumentationStudentSignatureAction({
                schoolUuid,
                lessonUuid,
                payload: { signatureMethod: 'paper' },
            }),
        );
    };

    const lockOfficialEntry = () => {
        runOfficialEntryAction(() =>
            lockLessonDocumentationAction({ schoolUuid, lessonUuid }),
        );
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
                        <div className="bg-muted/40 flex items-center gap-2 rounded-md border p-4 text-sm">
                            <Spinner />
                            Pobieranie dokumentacji lekcji...
                        </div>
                    ) : null}

                    {errorMessage ? (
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
                            <div className="bg-card rounded-md border p-3">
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
                            {!editMode ? (
                                <OfficialEntryActions
                                    entry={documentation.officialEntry}
                                    permissions={documentation.permissions}
                                    pending={actionPending || pending || saving}
                                    onInstructorSign={signAsInstructor}
                                    onStudentSign={confirmStudentSignature}
                                    onLock={lockOfficialEntry}
                                />
                            ) : null}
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
                                    <LessonDocumentationExportPanel
                                        schoolUuid={schoolUuid}
                                        lessonUuid={lessonUuid}
                                        exportPayload={exportPayload}
                                        canExport={
                                            documentation.permissions
                                                .canExportOfficialEntry
                                        }
                                        pending={
                                            pending || actionPending || saving
                                        }
                                        errorMessage={exportErrorMessage}
                                        onPrepare={prepareExportPayload}
                                    />
                                    <LessonDocumentationAuditLogPanel
                                        auditLog={auditLog}
                                        pending={
                                            pending || actionPending || saving
                                        }
                                        errorMessage={auditErrorMessage}
                                        onRefresh={() => {
                                            startActionTransition(async () => {
                                                await loadAuditLog();
                                            });
                                        }}
                                    />
                                    <LessonDocumentationAmendmentsPanel
                                        amendments={amendments}
                                        officialEntry={
                                            documentation.officialEntry
                                        }
                                        canRequest={
                                            documentation.permissions
                                                .canCorrectOfficialEntry
                                        }
                                        pending={
                                            pending || actionPending || saving
                                        }
                                        submitting={actionPending}
                                        errorMessage={amendmentErrorMessage}
                                        onRefresh={() => {
                                            startActionTransition(async () => {
                                                await loadAmendments();
                                            });
                                        }}
                                        onSubmit={requestAmendment}
                                        onApprove={approveAmendment}
                                        onReject={rejectAmendment}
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
                                disabled={saving || actionPending}
                                onClick={cancelEditing}
                            >
                                <X className="size-4" aria-hidden="true" />
                                Anuluj
                            </Button>
                            <Button
                                type="button"
                                disabled={saving || actionPending}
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
                                    disabled={
                                        pending || saving || actionPending
                                    }
                                    onClick={loadDocumentation}
                                >
                                    Odśwież
                                </Button>
                            ) : null}
                            {canEdit ? (
                                <Button
                                    type="button"
                                    disabled={
                                        pending || saving || actionPending
                                    }
                                    onClick={startEditing}
                                >
                                    <Pencil
                                        className="size-4"
                                        aria-hidden="true"
                                    />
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
