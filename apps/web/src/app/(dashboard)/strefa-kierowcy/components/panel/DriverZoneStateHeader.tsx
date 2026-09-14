import { GraduationCap } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { SignTile } from '@/components/brand';
import { Card, CardContent } from '@/components/ui/card';

import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';
import { BRAND_NAME } from '@/lib/brand';
import type { CourseReadiness } from '@/lib/course-readiness/schemas';
import { formatCountPl, type PluralForms } from '@/utils/pluralize-pl';

import type { DriverZoneMove } from '../../lib/panel/next-moves';
import type { DriverZoneWaitingTrack } from '../../lib/panel/waiting-tracks';

const ACTIVE_COURSE_FORMS: PluralForms = {
    one: 'aktywny kurs',
    few: 'aktywne kursy',
    many: 'aktywnych kursów',
};

interface DriverZoneStateHeaderProps {
    course: MyCourse | null;
    readiness: CourseReadiness | null;
    moves: DriverZoneMove[];
    waiting: DriverZoneWaitingTrack[];
    activeCourseCount: number;
    failed: boolean;
}

/** One sentence: whose move it is. Everything below only expands on it. */
const getHeadline = (
    course: MyCourse | null,
    moves: DriverZoneMove[],
    waiting: DriverZoneWaitingTrack[],
    failed: boolean,
): string => {
    if (failed) return 'Nie udało się odczytać Twojego kursu';
    if (!course) return `Nie masz jeszcze kursu w ${BRAND_NAME}`;
    if (moves.length > 0) return 'Ruch po Twojej stronie';
    if (waiting.length > 0) return `Czekasz na: ${waiting[0]?.ownerLabel}`;

    return 'Nic po Twojej stronie';
};

const getPkkLine = (readiness: CourseReadiness | null): string => {
    const manual = readiness?.manual;
    if (!manual) return 'Nie znamy jeszcze statusu PKK';

    if (manual.pkkDownloadedAt && !manual.pkkReturnedAt) {
        return 'PKK jest u szkoły';
    }

    if (manual.pkkNumber) return 'PKK założone';

    return 'PKK jeszcze nie ma';
};

export const DriverZoneStateHeader = ({
    course,
    readiness,
    moves,
    waiting,
    activeCourseCount,
    failed,
}: DriverZoneStateHeaderProps) => (
    <Card marker>
        <CardContent className="flex items-start gap-4 p-6">
            <SignTile icon={GraduationCap} size="sm" />

            <div className="min-w-0 space-y-1">
                <Heading level={2}>
                    {getHeadline(course, moves, waiting, failed)}
                </Heading>

                {course ? (
                    <p className="text-muted-foreground text-sm">
                        Kat. {course.category} · {course.school.name} ·{' '}
                        {getPkkLine(readiness)}
                    </p>
                ) : (
                    <p className="text-muted-foreground text-sm">
                        {failed
                            ? 'Spróbuj odświeżyć stronę. Plan drogi i zmiany prawne działają niezależnie od tego.'
                            : 'Plan drogi do prawa jazdy jest niżej i obowiązuje tak samo. Po zapisie na kurs pokażemy tu, na kogo czekasz i co masz zrobić.'}
                    </p>
                )}

                {activeCourseCount > 1 && (
                    <p className="text-muted-foreground text-xs">
                        Masz{' '}
                        {formatCountPl(activeCourseCount, ACTIVE_COURSE_FORMS)}.
                        Pokazujemy ten rozpoczęty najwcześniej.
                    </p>
                )}
            </div>
        </CardContent>
    </Card>
);
