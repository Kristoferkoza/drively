'use client';

import { useId, useState, useTransition, type ReactNode } from 'react';

import {
    AlertCircle,
    FileText,
    LockKeyhole,
    Pencil,
    Save,
    ShieldCheck,
    X,
} from 'lucide-react';

import { Badge, type BadgeVariant } from '@/components/ui/badge';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';

import { formatDate, formatDateTime } from '@/lib/formatters/date';
import { formatNumber } from '@/lib/formatters/number';
import {
    lessonDocumentationUpdatePayloadSchema,
    type LessonDocumentation,
    type LessonDocumentationUpdateInput,
    type LessonOfficialEntry,
    type LessonOfficialEntryStatus,
    type LessonTeachingNote,
} from '@/lib/lesson/documentation-schemas';

import {
    getLessonDocumentationAction,
    updateLessonDocumentationAction,
    type LessonDocumentationActionResult,
    type LessonDocumentationMutationResult,
} from '../../lib/actions';

interface LessonDocumentationDialogProps {
    schoolUuid: string;
    lessonUuid: string;
    triggerClassName?: string;
}

interface LessonOfficialEntryDraft {
    durationMinutes: string;
    practiceUnits: string;
    kilometers: string;
    officialTopic: string;
    vehicleRegistrationSnapshot: string;
    instructorRecordNumberSnapshot: string;
}

interface LessonTeachingNoteDraft {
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

interface LessonDocumentationDraft {
    officialEntry: LessonOfficialEntryDraft;
    teachingNote: LessonTeachingNoteDraft;
}

type FieldErrors = Map<string, string>;

type TextInputType = 'text' | 'number';

const statusVariantMap: Record<LessonOfficialEntryStatus, BadgeVariant> = {
    draft: 'pending',
    started: 'pending',
    completed: 'pending',
    signed: 'success',
    locked: 'success',
    corrected: 'warning',
    legacy_unverified: 'warning',
};

const EMPTY_VALUE = '—';
const PROGRESS_EMPTY_VALUE = 'none';

const visibilityOptions = [
    { value: 'staff_only', label: 'Tylko zespół szkoły' },
    { value: 'visible_to_student', label: 'Widoczna dla kursanta' },
    { value: 'manager_only', label: 'Tylko managerowie' },
] as const;

const formatOptionalText = (value?: string | null): string => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : EMPTY_VALUE;
};

const formatOptionalNumber = (value?: number | null): string =>
    value == null ? EMPTY_VALUE : formatNumber(value);

const formatPracticeUnits = (value: number): string => {
    const formatted = new Intl.NumberFormat('pl-PL', {
        minimumFractionDigits: value % 1 === 0 ? 0 : 2,
        maximumFractionDigits: 2,
    }).format(value);

    return `${formatted} godz.`;
};

const getEditableNumberValue = (value?: number | null): string =>
    value == null ? '' : String(value);

const getFieldError = (errors: FieldErrors, name: string): string | undefined =>
    errors.get(name);

const getZodFieldErrors = (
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

const createDraft = (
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

const getUpdatedOfficialDraft = (
    draft: LessonOfficialEntryDraft,
    field: keyof LessonOfficialEntryDraft,
    value: string,
): LessonOfficialEntryDraft => {
    switch (field) {
        case 'durationMinutes':
            return { ...draft, durationMinutes: value };
        case 'practiceUnits':
            return { ...draft, practiceUnits: value };
        case 'kilometers':
            return { ...draft, kilometers: value };
        case 'officialTopic':
            return { ...draft, officialTopic: value };
        case 'vehicleRegistrationSnapshot':
            return { ...draft, vehicleRegistrationSnapshot: value };
        case 'instructorRecordNumberSnapshot':
            return { ...draft, instructorRecordNumberSnapshot: value };
    }
};

const getUpdatedTeachingNoteDraft = (
    draft: LessonTeachingNoteDraft,
    field: keyof LessonTeachingNoteDraft,
    value: string,
): LessonTeachingNoteDraft => {
    switch (field) {
        case 'visibility':
            return { ...draft, visibility: value };
        case 'programTopic':
            return { ...draft, programTopic: value };
        case 'routeSummary':
            return { ...draft, routeSummary: value };
        case 'tasksPerformed':
            return { ...draft, tasksPerformed: value };
        case 'mistakes':
            return { ...draft, mistakes: value };
        case 'instructorInterventions':
            return { ...draft, instructorInterventions: value };
        case 'progressRating':
            return { ...draft, progressRating: value };
        case 'nextLessonPlan':
            return { ...draft, nextLessonPlan: value };
        case 'privateNote':
            return { ...draft, privateNote: value };
    }
};

const buildUpdatePayload = (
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
        };
    }

    return payload;
};

const DataField = ({ label, children }: { label: string; children: ReactNode }) => (
    <div className="rounded-md border bg-card px-3 py-2">
        <dt className="text-muted-foreground text-xs font-normal">{label}</dt>
        <dd className="mt-1 text-sm font-bold wrap-break-word">{children}</dd>
    </div>
);

const Section = ({
    title,
    description,
    children,
}: {
    title: string;
    description?: string;
    children: ReactNode;
}) => {
    const headingId = useId();

    return (
        <section className="space-y-3" aria-labelledby={headingId}>
            <div className="space-y-1">
                <h3 id={headingId} className="text-sm font-bold">
                    {title}
                </h3>
                {description ? (
                    <p className="text-muted-foreground text-xs">
                        {description}
                    </p>
                ) : null}
            </div>
            {children}
        </section>
    );
};

const FieldError = ({ id, message }: { id: string; message?: string }) => {
    if (!message) return null;

    return (
        <p id={id} className="text-destructive text-xs" role="alert">
            {message}
        </p>
    );
};

const EditTextField = ({
    label,
    value,
    onChange,
    error,
    description,
    type = 'text',
    min,
    max,
    step,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    error?: string;
    description?: string;
    type?: TextInputType;
    min?: number;
    max?: number;
    step?: number;
}) => {
    const id = useId();
    const descriptionId = `${id}-description`;
    const errorId = `${id}-error`;

    return (
        <div className="space-y-2">
            <Label htmlFor={id} className="text-sm">
                {label}
            </Label>
            <Input
                id={id}
                type={type}
                min={min}
                max={max}
                step={step}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                aria-invalid={Boolean(error)}
                aria-describedby={
                    error ? errorId : description ? descriptionId : undefined
                }
            />
            {description ? (
                <p id={descriptionId} className="text-muted-foreground text-xs">
                    {description}
                </p>
            ) : null}
            <FieldError id={errorId} message={error} />
        </div>
    );
};

const EditTextareaField = ({
    label,
    value,
    onChange,
    error,
    description,
    rows = 3,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    error?: string;
    description?: string;
    rows?: number;
}) => {
    const id = useId();
    const descriptionId = `${id}-description`;
    const errorId = `${id}-error`;

    return (
        <div className="space-y-2">
            <Label htmlFor={id} className="text-sm">
                {label}
            </Label>
            <Textarea
                id={id}
                value={value}
                rows={rows}
                onChange={(event) => onChange(event.target.value)}
                aria-invalid={Boolean(error)}
                aria-describedby={
                    error ? errorId : description ? descriptionId : undefined
                }
            />
            {description ? (
                <p id={descriptionId} className="text-muted-foreground text-xs">
                    {description}
                </p>
            ) : null}
            <FieldError id={errorId} message={error} />
        </div>
    );
};

const VisibilitySelectField = ({
    value,
    onChange,
    error,
}: {
    value: string;
    onChange: (value: string) => void;
    error?: string;
}) => {
    const id = useId();
    const labelId = `${id}-label`;
    const errorId = `${id}-error`;

    return (
        <div className="space-y-2">
            <Label id={labelId} className="text-sm">
                Widoczność notatki
            </Label>
            <Select value={value} onValueChange={onChange}>
                <SelectTrigger
                    className="w-full"
                    aria-labelledby={labelId}
                    aria-describedby={error ? errorId : undefined}
                    aria-invalid={Boolean(error)}
                >
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {visibilityOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <FieldError id={errorId} message={error} />
        </div>
    );
};

const ProgressRatingSelectField = ({
    value,
    onChange,
    error,
}: {
    value: string;
    onChange: (value: string) => void;
    error?: string;
}) => {
    const id = useId();
    const labelId = `${id}-label`;
    const errorId = `${id}-error`;

    return (
        <div className="space-y-2">
            <Label id={labelId} className="text-sm">
                Ocena postępu
            </Label>
            <Select
                value={value || PROGRESS_EMPTY_VALUE}
                onValueChange={(nextValue) =>
                    onChange(
                        nextValue === PROGRESS_EMPTY_VALUE ? '' : nextValue,
                    )
                }
            >
                <SelectTrigger
                    className="w-full"
                    aria-labelledby={labelId}
                    aria-describedby={error ? errorId : undefined}
                    aria-invalid={Boolean(error)}
                >
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={PROGRESS_EMPTY_VALUE}>
                        Bez oceny
                    </SelectItem>
                    {[1, 2, 3, 4, 5].map((rating) => (
                        <SelectItem key={rating} value={String(rating)}>
                            {rating}/5
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <FieldError id={errorId} message={error} />
        </div>
    );
};

const NoteBlock = ({ label, value }: { label: string; value?: string }) => {
    const content = value?.trim();
    if (!content) return null;

    return (
        <div className="rounded-md border bg-card p-3">
            <p className="text-muted-foreground text-xs font-normal">{label}</p>
            <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">
                {content}
            </p>
        </div>
    );
};

const OfficialEntryStatusBadge = ({ entry }: { entry: LessonOfficialEntry }) => (
    <Badge variant={statusVariantMap[entry.status]}>
        {entry.statusLabel}
    </Badge>
);

const OfficialEntryPanel = ({ entry }: { entry: LessonOfficialEntry | null }) => {
    if (!entry) {
        return (
            <div className="rounded-md border border-dashed bg-muted/40 p-4 text-sm">
                Brak oficjalnego wpisu dokumentacji dla tej lekcji.
            </div>
        );
    }

    return (
        <Section
            title="Wpis oficjalny"
            description={[
                'Dane do karty przeprowadzonych zajęć.',
                'Ten widok nie zawiera danych kontaktowych kursanta.',
            ].join(' ')}
        >
            <div className="flex flex-wrap items-center gap-2">
                <OfficialEntryStatusBadge entry={entry} />
                {entry.lockedAt ? (
                    <Badge variant="success" icon={LockKeyhole}>
                        Zablokowany
                    </Badge>
                ) : null}
            </div>

            <dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                <DataField label="Kursant">
                    {formatOptionalText(entry.studentNameSnapshot)}
                </DataField>
                <DataField label="Kategoria">
                    {formatOptionalText(entry.categorySnapshot)}
                </DataField>
                <DataField label="Data lekcji">
                    {formatDate(entry.lessonDate)}
                </DataField>
                <DataField label="Start">
                    {formatDateTime(entry.startedAt)}
                </DataField>
                <DataField label="Koniec">
                    {formatDateTime(entry.endedAt)}
                </DataField>
                <DataField label="Czas trwania">
                    {entry.durationMinutes} min
                </DataField>
                <DataField label="Jednostki praktyczne">
                    {formatPracticeUnits(entry.practiceUnits)}
                </DataField>
                <DataField label="Kilometry">
                    {formatOptionalNumber(entry.kilometers)}
                </DataField>
                <DataField label="Pojazd / nr rej.">
                    {formatOptionalText(entry.vehicleRegistrationSnapshot)}
                </DataField>
                <DataField label="Instruktor">
                    {formatOptionalText(entry.instructorNameSnapshot)}
                </DataField>
                <DataField label="Nr ewidencyjny instruktora">
                    {formatOptionalText(entry.instructorRecordNumberSnapshot)}
                </DataField>
                <DataField label="Temat oficjalny">
                    {formatOptionalText(entry.officialTopic)}
                </DataField>
            </dl>

            <dl className="grid gap-2 sm:grid-cols-2">
                <DataField label="Podpis instruktora">
                    {entry.instructorSignedAt
                        ? `${formatDateTime(entry.instructorSignedAt)}${
                              entry.instructorSignatureMethod
                                  ? ` · ${entry.instructorSignatureMethod}`
                                  : ''
                          }`
                        : 'Oczekuje'}
                </DataField>
                <DataField label="Podpis kursanta">
                    {entry.studentSignedAt
                        ? `${formatDateTime(entry.studentSignedAt)}${
                              entry.studentSignatureMethod
                                  ? ` · ${entry.studentSignatureMethod}`
                                  : ''
                          }`
                        : 'Oczekuje'}
                </DataField>
                <DataField label="Blokada wpisu">
                    {entry.lockedAt
                        ? `${formatDateTime(entry.lockedAt)}${
                              entry.lockedByName ? ` · ${entry.lockedByName}` : ''
                          }`
                        : 'Nie zablokowano'}
                </DataField>
                <DataField label="Ostatnia aktualizacja">
                    {formatDateTime(entry.updatedAt)}
                </DataField>
            </dl>
        </Section>
    );
};

const OfficialEntryEditPanel = ({
    entry,
    draft,
    fieldErrors,
    onChange,
}: {
    entry: LessonOfficialEntry | null;
    draft: LessonOfficialEntryDraft;
    fieldErrors: FieldErrors;
    onChange: (field: keyof LessonOfficialEntryDraft, value: string) => void;
}) => (
    <Section
        title="Wpis oficjalny"
        description={[
            'Edycja roboczych danych formalnych.',
            'Daty, godziny i podpisy pozostają w tym kroku tylko do podglądu.',
        ].join(' ')}
    >
        {entry ? (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                <DataField label="Data lekcji">
                    {formatDate(entry.lessonDate)}
                </DataField>
                <DataField label="Start">
                    {formatDateTime(entry.startedAt)}
                </DataField>
                <DataField label="Koniec">
                    {formatDateTime(entry.endedAt)}
                </DataField>
            </div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2">
            <EditTextField
                label="Czas trwania (min)"
                type="number"
                min={1}
                max={600}
                step={1}
                value={draft.durationMinutes}
                onChange={(value) => onChange('durationMinutes', value)}
                error={getFieldError(
                    fieldErrors,
                    'officialEntry.durationMinutes',
                )}
            />
            <EditTextField
                label="Jednostki praktyczne"
                type="number"
                min={0.25}
                max={10}
                step={0.25}
                value={draft.practiceUnits}
                onChange={(value) => onChange('practiceUnits', value)}
                error={getFieldError(fieldErrors, 'officialEntry.practiceUnits')}
                description="Np. 2 dla 90 minut przy jednostce 45-minutowej."
            />
            <EditTextField
                label="Kilometry"
                type="number"
                min={0}
                max={1000}
                step={0.1}
                value={draft.kilometers}
                onChange={(value) => onChange('kilometers', value)}
                error={getFieldError(fieldErrors, 'officialEntry.kilometers')}
            />
            <EditTextField
                label="Numer rejestracyjny pojazdu"
                value={draft.vehicleRegistrationSnapshot}
                onChange={(value) =>
                    onChange('vehicleRegistrationSnapshot', value)
                }
                error={getFieldError(
                    fieldErrors,
                    'officialEntry.vehicleRegistrationSnapshot',
                )}
            />
            <EditTextField
                label="Nr ewidencyjny instruktora"
                value={draft.instructorRecordNumberSnapshot}
                onChange={(value) =>
                    onChange('instructorRecordNumberSnapshot', value)
                }
                error={getFieldError(
                    fieldErrors,
                    'officialEntry.instructorRecordNumberSnapshot',
                )}
            />
            <EditTextField
                label="Temat oficjalny"
                value={draft.officialTopic}
                onChange={(value) => onChange('officialTopic', value)}
                error={getFieldError(fieldErrors, 'officialEntry.officialTopic')}
            />
        </div>
    </Section>
);

const TeachingNotePanel = ({ note }: { note: LessonTeachingNote | null }) => {
    if (!note) {
        return (
            <Section
                title="Notatka instruktorska"
                description="Brak dostępu do notatki albo notatka nie została jeszcze utworzona."
            >
                <div className="rounded-md border border-dashed bg-muted/40 p-4 text-sm">
                    W tym widoku pokazujemy tylko dane, do których masz uprawnienia.
                </div>
            </Section>
        );
    }

    return (
        <Section
            title="Notatka instruktorska"
            description={[
                'Wewnętrzna dokumentacja dydaktyczna.',
                'Domyślnie nie jest publicznym podsumowaniem dla kursanta.',
            ].join(' ')}
        >
            <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{note.visibilityLabel}</Badge>
                {note.progressRating ? (
                    <Badge variant="default">
                        Postęp: {note.progressRating}/5
                    </Badge>
                ) : null}
            </div>

            <div className="grid gap-2 md:grid-cols-2">
                <NoteBlock label="Temat programu" value={note.programTopic} />
                <NoteBlock label="Trasa / obszar jazdy" value={note.routeSummary} />
                <NoteBlock label="Wykonane zadania" value={note.tasksPerformed} />
                <NoteBlock label="Błędy do poprawy" value={note.mistakes} />
                <NoteBlock
                    label="Interwencje instruktora"
                    value={note.instructorInterventions}
                />
                <NoteBlock label="Plan kolejnej lekcji" value={note.nextLessonPlan} />
                <NoteBlock label="Notatka prywatna" value={note.privateNote} />
                <NoteBlock
                    label="Notatka historyczna"
                    value={note.legacyCompletionNote}
                />
            </div>

            <dl className="grid gap-2 sm:grid-cols-2">
                <DataField label="Utworzył">
                    {formatOptionalText(note.createdByName)}
                </DataField>
                <DataField label="Ostatnia aktualizacja">
                    {formatDateTime(note.updatedAt)}
                </DataField>
            </dl>
        </Section>
    );
};

const TeachingNoteEditPanel = ({
    draft,
    fieldErrors,
    onChange,
}: {
    draft: LessonTeachingNoteDraft;
    fieldErrors: FieldErrors;
    onChange: (field: keyof LessonTeachingNoteDraft, value: string) => void;
}) => (
    <Section
        title="Notatka instruktorska"
        description={[
            'Dane dydaktyczne są oddzielone od oficjalnego wpisu.',
            'Uważaj, aby nie wpisywać tu zbędnych danych wrażliwych.',
        ].join(' ')}
    >
        <div className="grid gap-4 md:grid-cols-2">
            <VisibilitySelectField
                value={draft.visibility}
                onChange={(value) => onChange('visibility', value)}
                error={getFieldError(fieldErrors, 'teachingNote.visibility')}
            />
            <ProgressRatingSelectField
                value={draft.progressRating}
                onChange={(value) => onChange('progressRating', value)}
                error={getFieldError(fieldErrors, 'teachingNote.progressRating')}
            />
            <EditTextField
                label="Temat programu"
                value={draft.programTopic}
                onChange={(value) => onChange('programTopic', value)}
                error={getFieldError(fieldErrors, 'teachingNote.programTopic')}
            />
            <EditTextField
                label="Trasa / obszar jazdy"
                value={draft.routeSummary}
                onChange={(value) => onChange('routeSummary', value)}
                error={getFieldError(fieldErrors, 'teachingNote.routeSummary')}
            />
            <EditTextareaField
                label="Wykonane zadania"
                value={draft.tasksPerformed}
                onChange={(value) => onChange('tasksPerformed', value)}
                error={getFieldError(fieldErrors, 'teachingNote.tasksPerformed')}
            />
            <EditTextareaField
                label="Błędy do poprawy"
                value={draft.mistakes}
                onChange={(value) => onChange('mistakes', value)}
                error={getFieldError(fieldErrors, 'teachingNote.mistakes')}
            />
            <EditTextareaField
                label="Interwencje instruktora"
                value={draft.instructorInterventions}
                onChange={(value) => onChange('instructorInterventions', value)}
                error={getFieldError(
                    fieldErrors,
                    'teachingNote.instructorInterventions',
                )}
            />
            <EditTextareaField
                label="Plan kolejnej lekcji"
                value={draft.nextLessonPlan}
                onChange={(value) => onChange('nextLessonPlan', value)}
                error={getFieldError(fieldErrors, 'teachingNote.nextLessonPlan')}
            />
            <div className="md:col-span-2">
                <EditTextareaField
                    label="Notatka prywatna"
                    value={draft.privateNote}
                    onChange={(value) => onChange('privateNote', value)}
                    error={getFieldError(fieldErrors, 'teachingNote.privateNote')}
                    description={[
                        'Widoczność tej sekcji jest ograniczona uprawnieniami.',
                        'Nie wpisuj danych, które nie są potrzebne do prowadzenia szkolenia.',
                    ].join(' ')}
                    rows={4}
                />
            </div>
        </div>
    </Section>
);

const PermissionSummary = ({
    documentation,
}: {
    documentation: LessonDocumentation;
}) => {
    const { permissions } = documentation;
    const actions = [
        permissions.canEditOfficialEntry ? 'Edycja wpisu oficjalnego' : null,
        permissions.canSignOfficialEntry ? 'Podpis wpisu' : null,
        permissions.canEditTeachingNote ? 'Edycja notatki' : null,
        permissions.canExportOfficialEntry ? 'Eksport' : null,
    ].filter(Boolean);

    return (
        <div className="rounded-md border bg-muted/40 p-3 text-xs">
            <div className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <div className="space-y-1">
                    <p className="font-bold">Zakres dostępu w tym widoku</p>
                    <p className="text-muted-foreground">
                        Notatka instruktorska:{' '}
                        {permissions.canViewTeachingNote
                            ? 'widoczna dla Twojej roli'
                            : 'ukryta dla Twojej roli'}
                        . Dostępne akcje:{' '}
                        {actions.length ? actions.join(', ') : 'tylko podgląd'}.
                    </p>
                </div>
            </div>
        </div>
    );
};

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
