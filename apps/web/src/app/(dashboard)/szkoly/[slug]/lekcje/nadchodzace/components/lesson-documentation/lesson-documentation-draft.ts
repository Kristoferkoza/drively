import type {
    LessonDocumentation,
    LessonDocumentationUpdateInput,
    lessonDocumentationUpdatePayloadSchema,
} from '@/lib/lesson/schemas/documentation';

export interface LessonOfficialEntryDraft {
    durationMinutes: string;
    practiceUnits: string;
    kilometers: string;
    officialTopic: string;
    vehicleRegistrationSnapshot: string;
    instructorRecordNumberSnapshot: string;
}

export interface LessonTeachingNoteDraft {
    visibility: string;
    programTopic: string;
    routeSummary: string;
    tasksPerformed: string;
    mistakes: string;
    instructorInterventions: string;
    progressRating: string;
    nextLessonPlan: string;
    privateNote: string;
}

export interface LessonDocumentationDraft {
    officialEntry: LessonOfficialEntryDraft;
    teachingNote: LessonTeachingNoteDraft;
}

export type FieldErrors = Map<string, string>;

const getEditableNumberValue = (value?: number | null): string =>
    value == null ? '' : String(value);

export const getFieldError = (
    errors: FieldErrors,
    name: string,
): string | undefined => errors.get(name);

export const getZodFieldErrors = (
    result: ReturnType<typeof lessonDocumentationUpdatePayloadSchema.safeParse>,
): FieldErrors => {
    if (result.success) return new Map();

    return result.error.issues.reduce<FieldErrors>((errors, issue) => {
        const key = issue.path.join('.');
        if (key && !errors.has(key)) {
            errors.set(key, issue.message);
        }
        return errors;
    }, new Map<string, string>());
};

export const createDraft = (
    documentation: LessonDocumentation,
): LessonDocumentationDraft => ({
    officialEntry: {
        durationMinutes: documentation.officialEntry
            ? String(documentation.officialEntry.durationMinutes)
            : '',
        practiceUnits: documentation.officialEntry
            ? getEditableNumberValue(documentation.officialEntry.practiceUnits)
            : '',
        kilometers: documentation.officialEntry
            ? getEditableNumberValue(documentation.officialEntry.kilometers)
            : '',
        officialTopic: documentation.officialEntry?.officialTopic ?? '',
        vehicleRegistrationSnapshot:
            documentation.officialEntry?.vehicleRegistrationSnapshot ?? '',
        instructorRecordNumberSnapshot:
            documentation.officialEntry?.instructorRecordNumberSnapshot ?? '',
    },
    teachingNote: {
        visibility: documentation.teachingNote?.visibility ?? 'staff_only',
        programTopic: documentation.teachingNote?.programTopic ?? '',
        routeSummary: documentation.teachingNote?.routeSummary ?? '',
        tasksPerformed: documentation.teachingNote?.tasksPerformed ?? '',
        mistakes: documentation.teachingNote?.mistakes ?? '',
        instructorInterventions:
            documentation.teachingNote?.instructorInterventions ?? '',
        progressRating: documentation.teachingNote?.progressRating
            ? String(documentation.teachingNote.progressRating)
            : '',
        nextLessonPlan: documentation.teachingNote?.nextLessonPlan ?? '',
        privateNote: documentation.teachingNote?.privateNote ?? '',
    },
});

export const getUpdatedOfficialDraft = (
    draft: LessonOfficialEntryDraft,
    field: keyof LessonOfficialEntryDraft,
    value: string,
): LessonOfficialEntryDraft => ({ ...draft, [field]: value });

export const getUpdatedTeachingNoteDraft = (
    draft: LessonTeachingNoteDraft,
    field: keyof LessonTeachingNoteDraft,
    value: string,
): LessonTeachingNoteDraft => ({ ...draft, [field]: value });

export const buildUpdatePayload = (
    documentation: LessonDocumentation,
    draft: LessonDocumentationDraft,
): LessonDocumentationUpdateInput => {
    const payload: LessonDocumentationUpdateInput = {};

    if (documentation.permissions.canEditOfficialEntry) {
        payload.officialEntry = {
            durationMinutes: draft.officialEntry.durationMinutes,
            practiceUnits: draft.officialEntry.practiceUnits,
            kilometers: draft.officialEntry.kilometers,
            officialTopic: draft.officialEntry.officialTopic,
            vehicleRegistrationSnapshot:
                draft.officialEntry.vehicleRegistrationSnapshot,
            instructorRecordNumberSnapshot:
                draft.officialEntry.instructorRecordNumberSnapshot,
            // The read the draft came from, so the backend refuses a save made after a colleague's.
            expectedUpdatedAt:
                documentation.officialEntry?.updatedAt.toISOString(),
        };
    }

    if (documentation.permissions.canEditTeachingNote) {
        payload.teachingNote = {
            visibility: draft.teachingNote.visibility,
            programTopic: draft.teachingNote.programTopic,
            routeSummary: draft.teachingNote.routeSummary,
            tasksPerformed: draft.teachingNote.tasksPerformed,
            mistakes: draft.teachingNote.mistakes,
            instructorInterventions: draft.teachingNote.instructorInterventions,
            progressRating: draft.teachingNote.progressRating,
            nextLessonPlan: draft.teachingNote.nextLessonPlan,
            privateNote: draft.teachingNote.privateNote,
            expectedUpdatedAt:
                documentation.teachingNote?.updatedAt.toISOString(),
        };
    }

    return payload;
};
