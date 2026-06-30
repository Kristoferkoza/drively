'use client';

import { useId, useState, useTransition, type ReactNode } from 'react';

import { FileText, LockKeyhole, ShieldCheck } from 'lucide-react';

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
import { Spinner } from '@/components/ui/spinner';

import { formatDate, formatDateTime } from '@/lib/formatters/date';
import { formatNumber } from '@/lib/formatters/number';
import type {
    LessonDocumentation,
    LessonOfficialEntry,
    LessonOfficialEntryStatus,
    LessonTeachingNote,
} from '@/lib/lesson/documentation-schemas';

import {
    getLessonDocumentationAction,
    type LessonDocumentationActionResult,
} from '../../lib/actions';

interface LessonDocumentationDialogProps {
    schoolUuid: string;
    lessonUuid: string;
    triggerClassName?: string;
}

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
            description="Dane do karty przeprowadzonych zajęć. Ten widok nie zawiera danych kontaktowych kursanta."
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
            description="Wewnętrzna dokumentacja dydaktyczna. Domyślnie nie jest publicznym podsumowaniem dla kursanta."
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
    const [documentation, setDocumentation] = useState<LessonDocumentation | null>(
        null,
    );
    const [errorMessage, setErrorMessage] = useState('');

    const loadDocumentation = () => {
        setErrorMessage('');
        startTransition(async () => {
            const result: LessonDocumentationActionResult =
                await getLessonDocumentationAction({ schoolUuid, lessonUuid });

            if (result.success) {
                setDocumentation(result.data);
                return;
            }

            setDocumentation(null);
            setErrorMessage(result.message);
        });
    };

    const handleOpenChange = (nextOpen: boolean) => {
        setOpen(nextOpen);
        if (nextOpen && !documentation) {
            loadDocumentation();
        }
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
                        Podgląd oficjalnego wpisu oraz notatki instruktorskiej,
                        jeśli Twoja rola ma do niej dostęp.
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
                            {errorMessage}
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
                            <OfficialEntryPanel
                                entry={documentation.officialEntry}
                            />
                            <TeachingNotePanel note={documentation.teachingNote} />
                        </>
                    ) : null}
                </div>

                <DialogFooter showCloseButton>
                    {documentation || errorMessage ? (
                        <Button
                            type="button"
                            variant="outline"
                            disabled={pending}
                            onClick={loadDocumentation}
                        >
                            Odśwież
                        </Button>
                    ) : null}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
