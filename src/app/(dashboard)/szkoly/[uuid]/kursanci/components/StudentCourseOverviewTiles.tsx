import { Calendar, CreditCard } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { DateTime } from '@/components/time/DateTime';

import { formatMoney } from '@/lib/formatters/money';

import type { SchoolStudentDetail } from '../lib/schemas';

interface StudentCourseOverviewTilesProps {
    student: Pick<
        SchoolStudentDetail,
        'nextLessonAt' | 'startedAt' | 'totalPrice'
    >;
}

export const StudentCourseOverviewTiles = ({
    student,
}: StudentCourseOverviewTilesProps) => (
    <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-xl border p-4">
            <IconText icon={Calendar} className="text-sm font-bold">
                Start kursu
            </IconText>
            <div className="mt-2 text-sm">
                <DateTime date={student.startedAt} />
            </div>
        </div>
        <div className="rounded-xl border p-4">
            <IconText icon={Calendar} className="text-sm font-bold">
                Najbliższa lekcja
            </IconText>
            <div className="mt-2 text-sm">
                {student.nextLessonAt ? (
                    <DateTime date={student.nextLessonAt} format="datetime" />
                ) : (
                    'Brak zaplanowanej lekcji'
                )}
            </div>
        </div>
        <div className="rounded-xl border p-4">
            <IconText icon={CreditCard} className="text-sm font-bold">
                Wartość kursu
            </IconText>
            <div className="mt-2 text-sm">
                {formatMoney(student.totalPrice)}
            </div>
        </div>
    </div>
);
