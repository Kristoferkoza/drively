import { Calendar, CreditCard } from 'lucide-react';

import { MetricTile, MetricTileGrid } from '@/components/metrics';
import { DateTime } from '@/components/time/DateTime';

import { formatMoney } from '@/lib/formatters/money';

import type { SchoolStudentDetail } from '../lib/schemas';

interface StudentCourseOverviewTilesProps {
    student: Pick<
        SchoolStudentDetail,
        'nextLessonAt' | 'startedAt' | 'totalPrice' | 'prepaidBeforeImport'
    >;
}

export const StudentCourseOverviewTiles = ({
    student,
}: StudentCourseOverviewTilesProps) => (
    <MetricTileGrid className="md:grid-cols-3 xl:grid-cols-3">
        <MetricTile
            variant="bordered"
            icon={Calendar}
            label="Start kursu"
            value={<DateTime date={student.startedAt} />}
        />
        <MetricTile
            variant="bordered"
            icon={Calendar}
            label="Najbliższa lekcja"
            value={
                student.nextLessonAt ? (
                    <DateTime date={student.nextLessonAt} format="datetime" />
                ) : (
                    'Brak zaplanowanej lekcji'
                )
            }
        />
        <MetricTile
            variant="bordered"
            icon={CreditCard}
            label="Wartość kursu"
            value={
                student.totalPrice === null
                    ? '—'
                    : formatMoney(student.totalPrice)
            }
            /* Only for someone who arrived with a course already part-paid.
               For everyone who started here it is zero, and a tile saying
               "paid nothing before us" is noise on every other card. */
            helper={
                student.prepaidBeforeImport
                    ? `Wpłacono przed przeniesieniem: ${formatMoney(
                          student.prepaidBeforeImport,
                      )}`
                    : undefined
            }
        />
    </MetricTileGrid>
);
