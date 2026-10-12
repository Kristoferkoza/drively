import { DateTime } from '@/components/time/DateTime';

import { formatMinutesDuration } from '@/lib/formatters/number';
import { safeGet } from '@/utils/safe-get';

import { THEORY_ATTENDANCE_STATUS_LABELS } from '../../teoria/lib/schemas';
import type { TheorySchedule } from './theory-schedule-schemas';

/** Art. 27 ust. 1 pkt 2a wants date, place and hours; the template version prints unresolved. */
export const TheoryScheduleDocument = ({
    schedule,
}: {
    schedule: TheorySchedule;
}) => (
    // A filed document is a surface of the page: without the sheet it read as raw
    // text spilled onto the background. White in both themes, this is paper.
    <article
        data-theory-schedule-root
        className="space-y-4 rounded-lg border bg-white p-6"
    >
        <header className="space-y-1">
            <h2 className="text-lg font-bold">
                Harmonogram zajęć teoretycznych
            </h2>
            <p className="text-sm">{schedule.schoolName}</p>
            <p className="text-sm">
                {schedule.studentName} · kategoria {schedule.category}
                {schedule.courseLabel ? ` · ${schedule.courseLabel}` : ''}
            </p>
            <p className="text-muted-foreground text-xs">
                Podstawa: art. 27 ust. 1 pkt 2a ustawy o kierujących pojazdami
            </p>
        </header>

        {/* No register means no classes to list or count: the hours are the
            school's counter, and the sheet says so instead of printing 0%. */}
        {schedule.summary.theorySourceLabel ? (
            <p className="text-sm">
                Godziny teorii {schedule.summary.theorySourceLabel}.
            </p>
        ) : (
            <>
                <table className="w-full border-collapse text-sm">
                    <caption className="sr-only">
                        Zajęcia teoretyczne kursu wraz z terminem, miejscem i
                        obecnością
                    </caption>
                    <thead>
                        <tr>
                            <th scope="col" className="border p-2 text-left">
                                Termin
                            </th>
                            <th scope="col" className="border p-2 text-left">
                                Godziny
                            </th>
                            <th scope="col" className="border p-2 text-left">
                                Temat
                            </th>
                            <th scope="col" className="border p-2 text-left">
                                Miejsce
                            </th>
                            <th scope="col" className="border p-2 text-left">
                                Obecność
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {schedule.entries.map((entry) => (
                            <tr key={entry.sessionUuid}>
                                <td className="border p-2">
                                    <DateTime
                                        date={entry.startsAt}
                                        format="date"
                                    />
                                </td>
                                <td className="border p-2">
                                    <DateTime
                                        date={entry.startsAt}
                                        format="time"
                                    />
                                    {' – '}
                                    <DateTime
                                        date={entry.endsAt}
                                        format="time"
                                    />
                                    {` (${formatMinutesDuration(entry.durationMinutes)})`}
                                </td>
                                <td className="border p-2">{entry.topic}</td>
                                <td className="border p-2">{entry.location}</td>
                                <td className="border p-2">
                                    {safeGet(
                                        THEORY_ATTENDANCE_STATUS_LABELS,
                                        entry.status,
                                    ) ?? entry.status}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <section className="space-y-1 text-sm">
                    <h2 className="font-bold">Podsumowanie</h2>
                    <p>
                        Zajęcia odnotowane: {schedule.summary.totalCount} ·
                        obecności: {schedule.summary.presentCount} (
                        {schedule.summary.attendancePercent}%) · łączny czas:{' '}
                        {formatMinutesDuration(schedule.summary.totalMinutes)}
                    </p>
                </section>
            </>
        )}

        <footer className="text-muted-foreground space-y-1 text-xs">
            <p>{schedule.templateVersion}</p>
            <p>
                Podpis kierownika ośrodka:
                ......................................
            </p>
        </footer>
    </article>
);
