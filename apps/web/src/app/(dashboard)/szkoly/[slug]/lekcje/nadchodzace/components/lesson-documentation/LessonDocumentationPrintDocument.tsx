import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';
import { formatDate, formatDateTime } from '@/lib/formatters/date';
import type { LessonDocumentationExportPayload } from '@/lib/lesson/documentation-schemas';
import { printTemplateLine } from '@/lib/print/template-version';

import {
    EMPTY_VALUE,
    formatOptionalNumber,
    formatOptionalText,
    formatPracticeUnits,
    formatSignatureMethod,
} from './lesson-documentation-formatters';

const formatNullablePracticeUnits = (value: number | null): string =>
    value == null ? EMPTY_VALUE : formatPracticeUnits(value);

const formatNullableDate = (value: Date | null): string =>
    value ? formatDate(value) : EMPTY_VALUE;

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

const PrintSection = ({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}) => (
    <section className="print-section">
        <h2>{title}</h2>
        {children}
    </section>
);

const PrintRows = ({
    rows,
}: {
    rows: Array<{ label: string; value: string | number }>;
}) => (
    <dl className="print-rows">
        {rows.map((row) => (
            <div key={row.label} className="print-row">
                <dt>{row.label}</dt>
                <dd>{row.value}</dd>
            </div>
        ))}
    </dl>
);

export const LessonDocumentationPrintDocument = ({
    payload,
    className,
    hiddenFromAssistiveTech = false,
}: {
    payload: LessonDocumentationExportPayload;
    className?: string;
    hiddenFromAssistiveTech?: boolean;
}) => (
    <article
        aria-hidden={hiddenFromAssistiveTech ? 'true' : undefined}
        className={cn('lesson-documentation-print-root', className)}
    >
        <header className="print-header">
            {/*
             * "Oficjalna" is gone from the title on purpose. The sheet carries the
             * official entry - that is what the note below says - but the layout
             * itself is a draft awaiting OSK practitioners, exactly like the other
             * seven. Titling it "official" made it the boldest claim of the eight
             * on the only sheet that did not disclose it.
             */}
            <h1>Dokumentacja lekcji jazdy</h1>
            <p>
                Wygenerowano: {formatDateTime(payload.generatedAt)} ·
                Przygotował: {formatOptionalText(payload.exportedByName)}
            </p>
            <p data-lesson-documentation-template>
                {printTemplateLine('lessonDocumentation')}
            </p>
            <p className="print-note">
                Dokument zawiera wyłącznie oficjalny wpis lekcji. Nie zawiera
                notatek instruktorskich ani prywatnych treści.
            </p>
        </header>

        <PrintSection title="Szkoła jazdy">
            <PrintRows
                rows={[
                    {
                        label: 'Nazwa',
                        value: formatOptionalText(payload.school.name),
                    },
                    {
                        label: 'Miasto',
                        value: formatOptionalText(payload.school.city),
                    },
                    {
                        label: 'Adres',
                        value: formatOptionalText(payload.school.street),
                    },
                    {
                        label: 'Kod pocztowy',
                        value: formatOptionalText(payload.school.postalCode),
                    },
                    {
                        label: 'Numer rejestru',
                        value: formatOptionalText(
                            payload.school.registryNumber,
                        ),
                    },
                    {
                        label: 'Organ rejestrowy',
                        value: formatOptionalText(
                            payload.school.registryAuthority,
                        ),
                    },
                ]}
            />
        </PrintSection>

        <PrintSection title="Kurs i kursant">
            <PrintRows
                rows={[
                    {
                        label: 'Kursant',
                        value: formatOptionalText(
                            payload.officialEntry.studentNameSnapshot,
                        ),
                    },
                    {
                        label: 'Kategoria',
                        value: formatOptionalText(payload.course.category),
                    },
                    {
                        label: 'Kurs',
                        value: formatOptionalText(payload.course.courseLabel),
                    },
                    {
                        label: 'Rozpoczęcie kursu',
                        value: formatNullableDate(payload.course.startedAt),
                    },
                    {
                        label: 'Praktyka zrealizowana',
                        value: formatNullablePracticeUnits(
                            payload.course.practiceDone,
                        ),
                    },
                    {
                        label: 'Praktyka wymagana',
                        value: formatNullablePracticeUnits(
                            payload.course.practiceRequired,
                        ),
                    },
                ]}
            />
        </PrintSection>

        <PrintSection title="Oficjalny wpis lekcji">
            <PrintRows
                rows={[
                    {
                        label: 'Data lekcji',
                        value: formatDate(payload.officialEntry.lessonDate),
                    },
                    {
                        label: 'Status',
                        value: payload.officialEntry.statusLabel,
                    },
                    {
                        label: 'Godzina rozpoczęcia',
                        value: formatDateTime(payload.officialEntry.startedAt),
                    },
                    {
                        label: 'Godzina zakończenia',
                        value: formatDateTime(payload.officialEntry.endedAt),
                    },
                    {
                        label: 'Czas trwania',
                        value: `${payload.officialEntry.durationMinutes} min`,
                    },
                    {
                        label: 'Jednostki praktyczne',
                        value: formatPracticeUnits(
                            payload.officialEntry.practiceUnits,
                        ),
                    },
                    {
                        label: 'Kilometry',
                        value: formatOptionalNumber(
                            payload.officialEntry.kilometers,
                        ),
                    },
                    {
                        label: 'Pojazd / nr rej.',
                        value: formatOptionalText(
                            payload.officialEntry.vehicleRegistrationSnapshot,
                        ),
                    },
                    {
                        label: 'Instruktor',
                        value: formatOptionalText(
                            payload.officialEntry.instructorNameSnapshot,
                        ),
                    },
                    {
                        label: 'Nr ewidencyjny instruktora',
                        value: formatOptionalText(
                            payload.officialEntry
                                .instructorRecordNumberSnapshot,
                        ),
                    },
                    {
                        label: 'Temat oficjalny',
                        value: formatOptionalText(
                            payload.officialEntry.officialTopic,
                        ),
                    },
                ]}
            />
        </PrintSection>

        <PrintSection title="Podpisy i blokada wpisu">
            <PrintRows
                rows={[
                    {
                        label: 'Podpis instruktora',
                        value: formatSignature(
                            payload.signatures.instructorSignedAt,
                            payload.signatures.instructorSignatureMethod,
                        ),
                    },
                    {
                        label: 'Podpis kursanta',
                        value: formatSignature(
                            payload.signatures.studentSignedAt,
                            payload.signatures.studentSignatureMethod,
                        ),
                    },
                    {
                        label: 'Blokada wpisu',
                        value: formatLock(
                            payload.signatures.lockedAt,
                            payload.signatures.lockedByName,
                        ),
                    },
                ]}
            />
        </PrintSection>

        <PrintSection title="Korekty ujęte w eksporcie">
            {payload.amendments.length > 0 ? (
                <table>
                    <thead>
                        <tr>
                            <th>Pole</th>
                            <th>Status</th>
                            <th>Nowa wartość</th>
                            <th>Powód</th>
                            <th>Rozpatrzenie</th>
                        </tr>
                    </thead>
                    <tbody>
                        {payload.amendments.map((amendment) => (
                            <tr key={amendment.uuid}>
                                <td>{amendment.fieldLabel}</td>
                                <td>{amendment.statusLabel}</td>
                                <td>{amendment.newValue}</td>
                                <td>{amendment.reason}</td>
                                <td>
                                    {amendment.resolvedAt
                                        ? `${formatDateTime(
                                              amendment.resolvedAt,
                                          )} · ${formatOptionalText(
                                              amendment.resolvedByName,
                                          )}`
                                        : 'Oczekuje'}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            ) : (
                <p>Brak korekt ujętych w eksporcie.</p>
            )}
        </PrintSection>
    </article>
);
