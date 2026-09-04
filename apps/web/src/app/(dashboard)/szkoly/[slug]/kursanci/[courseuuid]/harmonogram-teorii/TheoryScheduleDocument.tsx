import { DateTime } from '@/components/time/DateTime';

import { safeGet } from '@/utils/safeGet';

import { THEORY_ATTENDANCE_STATUS_LABELS } from '../../teoria/lib/schemas';
import type { TheorySchedule } from './theory-schedule-schemas';

const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    if (hours === 0) return `${rest} min`;
    return rest === 0 ? `${hours} godz.` : `${hours} godz. ${rest} min`;
};

/**
 * The course's theory schedule (L26-TEO-03).
 *
 * Art. 27 ust. 1 pkt 2a wants the date, the place and the start/end hours of
 * every class. The document says what happened and never claims to match an
 * official template, the template version is printed on it, unresolved.
 */
export const TheoryScheduleDocument = ({
    schedule,
}: {
    schedule: TheorySchedule;
}) => (
    // A filed document is a surface of the page, like the one on the driving
    // documentation print view: without the sheet it read as raw text spilled
    // onto the background, which is what "looks unfinished" meant in the phase 7
    // audit. White in both themes on purpose - this is paper.
    <article
        data-theory-schedule-root
        className="space-y-4 rounded-lg border bg-white p-6"
    >
        <header className="space-y-1">
            <h1 className="text-lg font-bold">
                Harmonogram zajęć teoretycznych
            </h1>
            <p className="text-sm">{schedule.schoolName}</p>
            <p className="text-sm">
                {schedule.studentName} · kategoria {schedule.category}
                {schedule.courseLabel ? ` · ${schedule.courseLabel}` : ''}
            </p>
            <p className="text-muted-foreground text-xs">
                Podstawa: art. 27 ust. 1 pkt 2a ustawy o kierujących pojazdami
            </p>
        </header>

        {schedule.entries.length === 0 ? (
            <p className="text-sm">
                Kurs nie ma jeszcze odnotowanych zajęć teoretycznych.
            </p>
        ) : (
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
                                <DateTime date={entry.startsAt} format="date" />
                            </td>
                            <td className="border p-2">
                                <DateTime date={entry.startsAt} format="time" />
                                {' – '}
                                <DateTime date={entry.endsAt} format="time" />
                                {` (${formatDuration(entry.durationMinutes)})`}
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
        )}

        <section className="space-y-1 text-sm">
            <h2 className="font-bold">Podsumowanie</h2>
            <p>
                Zajęcia odnotowane: {schedule.summary.totalCount} · obecności:{' '}
                {schedule.summary.presentCount} (
                {schedule.summary.attendancePercent}%) · łączny czas:{' '}
                {formatDuration(schedule.summary.totalMinutes)}
            </p>
        </section>

        <footer className="text-muted-foreground space-y-1 text-xs">
            <p>{schedule.templateVersion}</p>
            <p>
                Podpis kierownika ośrodka:
                ......................................
            </p>
        </footer>
    </article>
);
