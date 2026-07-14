import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';
import { formatDate, formatDateTime } from '@/lib/formatters/date';
import type { EnrollmentDocumentationCardResponse } from '@/lib/lesson/documentation-schemas';

import {
    formatOptionalText,
    formatTotalDuration,
    formatTotalKilometers,
    formatTotalPracticeUnits,
    isEnrollmentDocumentationCardDraft,
} from './enrollment-documentation-card-helpers';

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

export const EnrollmentDocumentationCardDocument = ({
    card,
    className,
}: {
    card: EnrollmentDocumentationCardResponse;
    className?: string;
}) => {
    const isDraft = isEnrollmentDocumentationCardDraft(card.completeness.status);

    return (
        <article
            className={cn('enrollment-documentation-card-root', className)}
        >
            <header className="print-header">
                <h1>Zbiorcza dokumentacja jazd kursanta</h1>
                <p>Wygenerowano: {formatDateTime(new Date())}</p>
                {isDraft ? (
                    <p
                        role="status"
                        className="enrollment-documentation-card-draft-badge font-bold"
                    >
                        Wersja robocza
                    </p>
                ) : null}
            </header>

            <PrintSection title="Szkoła jazdy">
                <PrintRows
                    rows={[
                        {
                            label: 'Nazwa',
                            value: formatOptionalText(card.school.name),
                        },
                        {
                            label: 'Miasto',
                            value: formatOptionalText(card.school.city),
                        },
                        {
                            label: 'Numer rejestru',
                            value: formatOptionalText(
                                card.school.registryNumber,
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
                            value: formatOptionalText(card.course.studentName),
                        },
                        {
                            label: 'Kurs',
                            value: formatOptionalText(card.course.courseLabel),
                        },
                        {
                            label: 'Kategoria',
                            value: formatOptionalText(card.course.category),
                        },
                        {
                            label: 'Rozpoczęcie kursu',
                            value: card.course.startedAt
                                ? formatDate(card.course.startedAt)
                                : formatOptionalText(null),
                        },
                    ]}
                />
            </PrintSection>

            <PrintSection title="Lekcje ujęte w dokumentacji">
                {card.items.length > 0 ? (
                    <table>
                        <thead>
                            <tr>
                                <th>Data</th>
                                <th>Godziny</th>
                                <th>Temat</th>
                                <th>Pojazd</th>
                                <th>Instruktor</th>
                                <th>Jednostki</th>
                                <th>Km</th>
                                <th>Podpisy</th>
                            </tr>
                        </thead>
                        <tbody>
                            {card.items.map((item) => (
                                <tr key={item.uuid}>
                                    <td>{formatDate(item.lessonDate)}</td>
                                    <td>
                                        {formatDateTime(item.startedAt)} –{' '}
                                        {formatDateTime(item.endedAt)}
                                    </td>
                                    <td>
                                        {formatOptionalText(
                                            item.officialTopic,
                                        )}
                                    </td>
                                    <td>
                                        {formatOptionalText(
                                            item.vehicleRegistrationSnapshot,
                                        )}
                                    </td>
                                    <td>
                                        {formatOptionalText(
                                            item.instructorNameSnapshot,
                                        )}
                                    </td>
                                    <td>
                                        {formatTotalPracticeUnits(
                                            item.practiceUnits,
                                        )}
                                    </td>
                                    <td>
                                        {formatTotalKilometers(
                                            item.kilometers,
                                        )}
                                    </td>
                                    <td>
                                        {item.instructorSignedAt &&
                                        item.studentSignedAt
                                            ? 'Podpisano'
                                            : 'Oczekuje'}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                ) : (
                    <p>Brak lekcji ujętych w dokumentacji.</p>
                )}
            </PrintSection>

            <PrintSection title="Podsumowanie">
                <PrintRows
                    rows={[
                        {
                            label: 'Liczba lekcji',
                            value: card.totals.entryCount,
                        },
                        {
                            label: 'Suma czasu',
                            value: formatTotalDuration(
                                card.totals.totalDurationMinutes,
                            ),
                        },
                        {
                            label: 'Suma jednostek praktycznych',
                            value: formatTotalPracticeUnits(
                                card.totals.totalPracticeUnits,
                            ),
                        },
                        {
                            label: 'Suma kilometrów',
                            value: formatTotalKilometers(
                                card.totals.totalKilometers,
                            ),
                        },
                    ]}
                />
            </PrintSection>
        </article>
    );
};
