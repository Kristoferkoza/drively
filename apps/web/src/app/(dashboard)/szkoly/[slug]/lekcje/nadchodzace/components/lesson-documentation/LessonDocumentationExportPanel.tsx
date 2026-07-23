'use client';

import Link from 'next/link';

import { Download, ExternalLink, FileText, Printer } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { formatDateTime } from '@/lib/formatters/date';
import type { LessonDocumentationExportPayload } from '@/lib/lesson/documentation-schemas';
import { schoolRoutes } from '@/lib/routes';

import { LessonDocumentationPrintView } from './LessonDocumentationPrintView';
import { DataField, Section } from './lesson-documentation-fields';
import {
    formatOptionalNumber,
    formatOptionalText,
    formatPracticeUnits,
    formatSignatureMethod,
} from './lesson-documentation-formatters';

const EMPTY_VALUE = '-';
const EXPORT_PANEL_DESCRIPTION =
    'Przygotuj bezpieczny payload oficjalnej dokumentacji lekcji ' +
    'pod wydruk albo przyszły PDF.';

const formatNullablePracticeUnits = (value: number | null): string =>
    value == null ? EMPTY_VALUE : formatPracticeUnits(value);

const formatSignature = (signedAt: Date | null, method: string): string => {
    if (!signedAt) return 'Oczekuje';

    const methodLabel = formatSignatureMethod(method);
    return methodLabel
        ? `${formatDateTime(signedAt)} · ${methodLabel}`
        : formatDateTime(signedAt);
};

const formatLock = (lockedAt: Date | null, lockedByName: string): string => {
    if (!lockedAt) return 'Nie zablokowano';

    return lockedByName
        ? `${formatDateTime(lockedAt)} · ${lockedByName}`
        : formatDateTime(lockedAt);
};

const ExportPayloadPreview = ({
    payload,
}: {
    payload: LessonDocumentationExportPayload;
}) => (
    <div className="space-y-4">
        <dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            <DataField label="Wygenerowano">
                {formatDateTime(payload.generatedAt)}
            </DataField>
            <DataField label="Przygotował">
                {formatOptionalText(payload.exportedByName)}
            </DataField>
            <DataField label="Format">{payload.exportFormat}</DataField>
            <DataField label="Notatki instruktorskie">
                {payload.auditMetadata.containsTeachingNotes ? 'Tak' : 'Nie'}
            </DataField>
            <DataField label="Notatki prywatne">
                {payload.auditMetadata.containsPrivateNotes ? 'Tak' : 'Nie'}
            </DataField>
            <DataField label="Korekty">
                {payload.auditMetadata.amendmentCount}
            </DataField>
        </dl>

        <div className="bg-muted/20 space-y-3 rounded-md border p-3">
            <h4 className="text-sm font-bold">Dane oficjalne</h4>
            <dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                <DataField label="Szkoła">
                    {formatOptionalText(payload.school.name)}
                </DataField>
                <DataField label="Numer rejestru">
                    {formatOptionalText(payload.school.registryNumber)}
                </DataField>
                <DataField label="Kursant">
                    {formatOptionalText(
                        payload.officialEntry.studentNameSnapshot,
                    )}
                </DataField>
                <DataField label="Kategoria">
                    {formatOptionalText(payload.officialEntry.categorySnapshot)}
                </DataField>
                <DataField label="Pojazd / nr rej.">
                    {formatOptionalText(
                        payload.officialEntry.vehicleRegistrationSnapshot,
                    )}
                </DataField>
                <DataField label="Instruktor">
                    {formatOptionalText(
                        payload.officialEntry.instructorNameSnapshot,
                    )}
                </DataField>
                <DataField label="Start">
                    {formatDateTime(payload.officialEntry.startedAt)}
                </DataField>
                <DataField label="Koniec">
                    {formatDateTime(payload.officialEntry.endedAt)}
                </DataField>
                <DataField label="Czas trwania">
                    {payload.officialEntry.durationMinutes} min
                </DataField>
                <DataField label="Jednostki praktyczne">
                    {formatPracticeUnits(payload.officialEntry.practiceUnits)}
                </DataField>
                <DataField label="Kilometry">
                    {formatOptionalNumber(payload.officialEntry.kilometers)}
                </DataField>
                <DataField label="Temat oficjalny">
                    {formatOptionalText(payload.officialEntry.officialTopic)}
                </DataField>
            </dl>
        </div>

        <div className="bg-muted/20 space-y-3 rounded-md border p-3">
            <h4 className="text-sm font-bold">Podpisy, kurs i korekty</h4>
            <dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                <DataField label="Podpis instruktora">
                    {formatSignature(
                        payload.signatures.instructorSignedAt,
                        payload.signatures.instructorSignatureMethod,
                    )}
                </DataField>
                <DataField label="Podpis kursanta">
                    {formatSignature(
                        payload.signatures.studentSignedAt,
                        payload.signatures.studentSignatureMethod,
                    )}
                </DataField>
                <DataField label="Blokada">
                    {formatLock(
                        payload.signatures.lockedAt,
                        payload.signatures.lockedByName,
                    )}
                </DataField>
                <DataField label="Kurs">
                    {formatOptionalText(payload.course.courseLabel)}
                </DataField>
                <DataField label="Praktyka zrealizowana">
                    {formatNullablePracticeUnits(payload.course.practiceDone)}
                </DataField>
                <DataField label="Praktyka wymagana">
                    {formatNullablePracticeUnits(
                        payload.course.practiceRequired,
                    )}
                </DataField>
            </dl>
        </div>
    </div>
);

export const LessonDocumentationExportPanel = ({
    schoolSlug,
    lessonUuid,
    exportPayload,
    canExport,
    pending,
    errorMessage,
    onPrepare,
}: {
    schoolSlug: string;
    lessonUuid: string;
    exportPayload: LessonDocumentationExportPayload | null;
    canExport: boolean;
    pending: boolean;
    errorMessage: string;
    onPrepare: () => void;
}) => {
    const printPreparedPayload = () => {
        if (!exportPayload) return;

        window.print();
    };

    const printHref = schoolRoutes.lessonDocumentationPrint.format({
        schoolSlug,
        lessonUuid,
    });

    return (
        <Section
            title="Eksport / wydruk"
            description={EXPORT_PANEL_DESCRIPTION}
        >
            <div className="bg-card space-y-4 rounded-md border p-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2 text-sm font-bold">
                            <FileText className="size-4" aria-hidden="true" />
                            Oficjalny payload do wydruku
                        </div>
                        <p className="text-muted-foreground text-xs">
                            Eksport nie zawiera notatek instruktorskich ani
                            prywatnych treści.
                        </p>
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={!canExport || pending}
                            onClick={onPrepare}
                        >
                            {pending ? (
                                <Spinner />
                            ) : (
                                <Download
                                    className="size-4"
                                    aria-hidden="true"
                                />
                            )}
                            Przygotuj wydruk
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={!exportPayload || pending}
                            onClick={printPreparedPayload}
                        >
                            <Printer className="size-4" aria-hidden="true" />
                            Drukuj z dialogu
                        </Button>
                        <Button
                            asChild
                            variant="outline"
                            size="sm"
                            className={
                                canExport && !pending
                                    ? undefined
                                    : 'pointer-events-none opacity-50'
                            }
                            aria-disabled={!canExport || pending}
                        >
                            <Link
                                href={printHref}
                                target="_blank"
                                rel="noreferrer"
                            >
                                <ExternalLink
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                Otwórz widok wydruku
                            </Link>
                        </Button>
                    </div>
                </div>

                {!canExport ? (
                    <p className="text-muted-foreground text-sm" role="status">
                        Nie masz uprawnień do przygotowania wydruku tej
                        dokumentacji.
                    </p>
                ) : null}

                {errorMessage ? (
                    <p className="text-destructive text-sm" role="alert">
                        {errorMessage}
                    </p>
                ) : null}

                {exportPayload ? (
                    <>
                        <ExportPayloadPreview payload={exportPayload} />
                        <LessonDocumentationPrintView payload={exportPayload} />
                    </>
                ) : (
                    <p className="text-muted-foreground text-sm">
                        Kliknij „Przygotuj wydruk”, aby pobrać aktualny
                        oficjalny payload dokumentacji.
                    </p>
                )}
            </div>
        </Section>
    );
};
