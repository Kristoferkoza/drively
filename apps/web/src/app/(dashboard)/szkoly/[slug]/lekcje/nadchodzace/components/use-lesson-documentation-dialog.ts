import { useState, useTransition } from 'react';

import {
    lessonDocumentationUpdatePayloadSchema,
    type LessonDocumentation,
} from '@/lib/lesson/schemas/documentation';

import {
    confirmLessonDocumentationStudentSignatureAction,
    getLessonDocumentationAction,
    lockLessonDocumentationAction,
    signLessonDocumentationAsInstructorAction,
    updateLessonDocumentationAction,
} from '../../lib/actions/documentation';
import type {
    LessonDocumentationActionResult,
    LessonDocumentationMutationResult,
} from '../../lib/types';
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

export const useLessonDocumentationDialog = (
    schoolSlug: string,
    lessonUuid: string,
) => {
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
    // Only an edit that changed something is worth a question on close.
    const dirty = Boolean(
        editMode &&
        documentation &&
        draft &&
        JSON.stringify(draft) !== JSON.stringify(createDraft(documentation)),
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

    return {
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
    };
};
