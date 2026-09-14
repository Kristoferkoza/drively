'use client';

import { LockKeyhole } from 'lucide-react';

import { DetailList } from '@/components/detail-list';
import { Badge, type BadgeVariant } from '@/components/ui/badge';

import { formatDate, formatDateTime } from '@/lib/formatters/date';
import {
    type LessonOfficialEntry,
    type LessonOfficialEntryStatus,
} from '@/lib/lesson/schemas/documentation';

import {
    getFieldError,
    type FieldErrors,
    type LessonOfficialEntryDraft,
} from './lesson-documentation-draft';
import {
    DataField,
    EditTextField,
    Section,
} from './lesson-documentation-fields';
import {
    formatOptionalNumber,
    formatOptionalText,
    formatPracticeUnits,
    formatSignatureMethod,
    getPracticeUnitsFieldDescription,
} from './lesson-documentation-formatters';

const statusVariantMap: Record<LessonOfficialEntryStatus, BadgeVariant> = {
    draft: 'pending',
    started: 'pending',
    completed: 'pending',
    signed: 'success',
    locked: 'success',
    corrected: 'warning',
    legacy_unverified: 'warning',
};

const OfficialEntryStatusBadge = ({
    entry,
}: {
    entry: LessonOfficialEntry;
}) => (
    <Badge variant={statusVariantMap[entry.status]}>{entry.statusLabel}</Badge>
);

export const OfficialEntryPanel = ({
    entry,
}: {
    entry: LessonOfficialEntry | null;
}) => {
    if (!entry) {
        return (
            <div className="bg-muted/40 rounded-md border border-dashed p-4 text-sm">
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
                {entry.lockedAt && (
                    <Badge variant="success" icon={LockKeyhole}>
                        Zablokowany
                    </Badge>
                )}
            </div>

            <DetailList columns={2} className="lg:grid-cols-3">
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
            </DetailList>

            <DetailList columns={2}>
                <DataField label="Podpis instruktora">
                    {entry.instructorSignedAt
                        ? `${formatDateTime(entry.instructorSignedAt)}${
                              entry.instructorSignatureMethod
                                  ? ` · ${formatSignatureMethod(
                                        entry.instructorSignatureMethod,
                                    )}`
                                  : ''
                          }`
                        : 'Oczekuje'}
                </DataField>
                <DataField label="Podpis kursanta">
                    {entry.studentSignedAt
                        ? `${formatDateTime(entry.studentSignedAt)}${
                              entry.studentSignatureMethod
                                  ? ` · ${formatSignatureMethod(
                                        entry.studentSignatureMethod,
                                    )}`
                                  : ''
                          }`
                        : 'Oczekuje'}
                </DataField>
                <DataField label="Blokada wpisu">
                    {entry.lockedAt
                        ? `${formatDateTime(entry.lockedAt)}${
                              entry.lockedByName
                                  ? ` · ${entry.lockedByName}`
                                  : ''
                          }`
                        : 'Nie zablokowano'}
                </DataField>
                <DataField label="Ostatnia aktualizacja">
                    {formatDateTime(entry.updatedAt)}
                </DataField>
            </DetailList>
        </Section>
    );
};

export const OfficialEntryEditPanel = ({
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
        {entry && (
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
        )}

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
                error={getFieldError(
                    fieldErrors,
                    'officialEntry.practiceUnits',
                )}
                description={getPracticeUnitsFieldDescription()}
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
                error={getFieldError(
                    fieldErrors,
                    'officialEntry.officialTopic',
                )}
            />
        </div>
    </Section>
);
