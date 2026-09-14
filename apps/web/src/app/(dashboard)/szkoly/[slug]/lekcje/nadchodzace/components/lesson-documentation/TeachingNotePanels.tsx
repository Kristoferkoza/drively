'use client';

import { DetailList } from '@/components/detail-list';
import { Badge } from '@/components/ui/badge';

import { formatDateTime } from '@/lib/formatters/date';
import { type LessonTeachingNote } from '@/lib/lesson/schemas/documentation';

import {
    getFieldError,
    type FieldErrors,
    type LessonTeachingNoteDraft,
} from './lesson-documentation-draft';
import {
    DataField,
    EditTextField,
    EditTextareaField,
    NoteBlock,
    ProgressRatingSelectField,
    Section,
    VisibilitySelectField,
} from './lesson-documentation-fields';
import { formatOptionalText } from './lesson-documentation-formatters';

export const TeachingNotePanel = ({
    note,
}: {
    note: LessonTeachingNote | null;
}) => {
    if (!note) {
        return (
            <Section
                title="Notatka instruktorska"
                description="Brak dostępu do notatki albo notatka nie została jeszcze utworzona."
            >
                <div className="bg-muted/40 rounded-md border border-dashed p-4 text-sm">
                    W tym widoku pokazujemy tylko dane, do których masz
                    uprawnienia.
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
                <NoteBlock
                    label="Trasa / obszar jazdy"
                    value={note.routeSummary}
                />
                <NoteBlock
                    label="Wykonane zadania"
                    value={note.tasksPerformed}
                />
                <NoteBlock label="Błędy do poprawy" value={note.mistakes} />
                <NoteBlock
                    label="Interwencje instruktora"
                    value={note.instructorInterventions}
                />
                <NoteBlock
                    label="Plan kolejnej lekcji"
                    value={note.nextLessonPlan}
                />
                <NoteBlock label="Notatka prywatna" value={note.privateNote} />
                <NoteBlock
                    label="Notatka historyczna"
                    value={note.legacyCompletionNote}
                />
            </div>

            <DetailList columns={2}>
                <DataField label="Utworzył">
                    {formatOptionalText(note.createdByName)}
                </DataField>
                <DataField label="Ostatnia aktualizacja">
                    {formatDateTime(note.updatedAt)}
                </DataField>
            </DetailList>
        </Section>
    );
};

export const TeachingNoteEditPanel = ({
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
                error={getFieldError(
                    fieldErrors,
                    'teachingNote.progressRating',
                )}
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
                error={getFieldError(
                    fieldErrors,
                    'teachingNote.tasksPerformed',
                )}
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
                error={getFieldError(
                    fieldErrors,
                    'teachingNote.nextLessonPlan',
                )}
            />
            <div className="md:col-span-2">
                <EditTextareaField
                    label="Notatka prywatna"
                    value={draft.privateNote}
                    onChange={(value) => onChange('privateNote', value)}
                    error={getFieldError(
                        fieldErrors,
                        'teachingNote.privateNote',
                    )}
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
