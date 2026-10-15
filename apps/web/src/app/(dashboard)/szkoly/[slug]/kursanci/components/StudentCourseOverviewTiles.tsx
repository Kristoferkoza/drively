import { CreditCard } from 'lucide-react';

import { MetricTile, MetricTileGrid } from '@/components/metrics';

import { formatMoney } from '@/lib/formatters/money';

import type { SchoolStudentDetail } from '../lib/schemas';

interface StudentCourseOverviewTilesProps {
    student: Pick<SchoolStudentDetail, 'totalPrice' | 'prepaidBeforeImport'>;
}

// The start and the next lesson stand in the header above; only the value of
// the course is said here, once. The backend sends no amount to a reader
// without finances, and then there is no tile at all.
export const StudentCourseOverviewTiles = ({
    student,
}: StudentCourseOverviewTilesProps) =>
    student.totalPrice === null ? null : (
        <MetricTileGrid className="md:grid-cols-3 xl:grid-cols-3">
            <MetricTile
                variant="bordered"
                icon={CreditCard}
                label="Wartość kursu"
                value={formatMoney(student.totalPrice)}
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
