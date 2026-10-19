import {
    PrintRows,
    PrintSection,
    type PrintRow,
} from '@/components/print/PrintSection';

import {
    formatDate,
    formatDateTime,
    formatDateTimeRange,
} from '@/lib/formatters/date';
import { formatPracticeHours } from '@/lib/formatters/number';
import type { EnrollmentDocumentationCardResponse } from '@/lib/lesson/schemas/documentation-export';
import { printTemplateLine } from '@/lib/print/template-version';
import { formatOptionalText } from '@/lib/print/text';

import {
    describePracticeHoursReconciliation,
    formatEnrollmentDocumentationCompletenessIssueSeverityLabel,
    formatTotalDuration,
    formatTotalKilometers,
    groupEnrollmentDocumentationCompletenessIssues,
    isEnrollmentDocumentationCardDraft,
} from './enrollment-documentation-card-helpers';

const TABLE_HEADERS = [
    'Data',
    'Godziny',
    'Temat',
    'Pojazd',
    'Instruktor',
    'Jednostki',
    'Km',
    'Podpisy',
];

export const EnrollmentDocumentationCardDocument = ({
    card,
    className,
}: {
    card: EnrollmentDocumentationCardResponse;
    className?: string;
}) => {
    const isDraft = isEnrollmentDocumentationCardDraft(
        card.completeness.status,
    );
    const issueGroups = groupEnrollmentDocumentationCompletenessIssues(
        card.completeness.issues,
    );

    const schoolRows: PrintRow[] = [
        { label: 'Nazwa', value: formatOptionalText(card.school.name) },
        { label: 'Miasto', value: formatOptionalText(card.school.city) },
        {
            label: 'Numer rejestru',
            value: formatOptionalText(card.school.registryNumber),
        },
    ];

    const courseRows: PrintRow[] = [
        {
            label: 'Kursant',
            value: formatOptionalText(card.course.studentName),
        },
        { label: 'Kurs', value: formatOptionalText(card.course.courseLabel) },
        { label: 'Kategoria', value: formatOptionalText(card.course.category) },
        {
            label: 'Rozpoczęcie kursu',
            value: card.course.startedAt
                ? formatDate(card.course.startedAt)
                : formatOptionalText(null),
        },
    ];

    const totalsRows: PrintRow[] = [
        { label: 'Liczba lekcji', value: card.totals.entryCount },
        {
            label: 'Suma czasu',
            value: formatTotalDuration(card.totals.totalDurationMinutes),
        },
        {
            label: 'Suma jednostek praktycznych (książka jazd)',
            value: formatPracticeHours(card.totals.totalPracticeUnits),
        },
        {
            label: 'Godziny praktyki wg postępu kursu',
            value:
                card.course.practiceDone == null
                    ? formatOptionalText(null)
                    : formatPracticeHours(card.course.practiceDone),
        },
        {
            label: 'Zgodność z książką jazd',
            value: describePracticeHoursReconciliation(
                card.totals.practiceHoursReconciled,
                card.completeness.issues,
            ),
        },
        {
            label: 'Suma kilometrów',
            value: formatTotalKilometers(card.totals.totalKilometers),
        },
    ];

    return (
        <article data-enrollment-documentation-card-root className={className}>
            <header className="print-header">
                <h2 data-enrollment-documentation-card-title>
                    Zbiorcza dokumentacja jazd kursanta
                </h2>
                <p>Wygenerowano: {formatDateTime(new Date())}</p>
                <p data-enrollment-documentation-card-template>
                    {printTemplateLine('enrollmentDocumentationCard')}
                </p>
                {isDraft && (
                    <p
                        role="status"
                        data-enrollment-documentation-card-draft-badge
                        className="font-bold"
                    >
                        Wersja robocza
                    </p>
                )}
            </header>

            {isDraft && card.completeness.issues.length > 0 && (
                <section
                    role="alert"
                    data-enrollment-documentation-card-warnings
                    className="print-section"
                >
                    <h2>Strona kontrolna: dokument jest niekompletny</h2>
                    <p>
                        Ten dokument nie jest jeszcze gotowy do finalnego
                        eksportu. Przed wydrukiem lub przekazaniem dalej
                        uzupełnij poniższe braki:
                    </p>
                    <ul>
                        {issueGroups.general.map((issue) => (
                            <li key={`${issue.code}-${issue.recordId}`}>
                                <span className="font-bold">
                                    {formatEnrollmentDocumentationCompletenessIssueSeverityLabel(
                                        issue.severity,
                                    )}
                                    :
                                </span>{' '}
                                {issue.message}
                            </li>
                        ))}
                        {issueGroups.lessons.map((group) => (
                            <li key={group.key}>
                                <span className="font-bold">
                                    {group.subject}
                                </span>
                                <ul className="pl-4">
                                    {group.issues.map((issue) => (
                                        <li key={issue.code}>
                                            <span className="font-bold">
                                                {formatEnrollmentDocumentationCompletenessIssueSeverityLabel(
                                                    issue.severity,
                                                )}
                                                :
                                            </span>{' '}
                                            {issue.detail}
                                        </li>
                                    ))}
                                </ul>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            <PrintSection title="Szkoła jazdy">
                <PrintRows rows={schoolRows} />
            </PrintSection>

            <PrintSection title="Kurs i kursant">
                <PrintRows rows={courseRows} />
            </PrintSection>

            <PrintSection title="Lekcje ujęte w dokumentacji">
                {card.items.length > 0 ? (
                    <table>
                        <thead>
                            <tr>
                                {TABLE_HEADERS.map((header) => (
                                    <th key={header}>{header}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {card.items.map((item) => (
                                <tr key={item.uuid}>
                                    <td>{formatDate(item.lessonDate)}</td>
                                    <td>
                                        {formatDateTimeRange(
                                            item.startedAt,
                                            item.endedAt,
                                        )}
                                    </td>
                                    <td>
                                        {formatOptionalText(item.officialTopic)}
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
                                        {formatPracticeHours(
                                            item.practiceUnits,
                                        )}
                                    </td>
                                    <td>
                                        {formatTotalKilometers(item.kilometers)}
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
                <PrintRows rows={totalsRows} />
            </PrintSection>
        </article>
    );
};
