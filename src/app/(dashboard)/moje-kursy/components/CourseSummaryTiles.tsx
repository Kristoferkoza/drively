import { Calendar, Clock } from 'lucide-react';

import type { MyCourse } from '../lib/schemas';
import {
    formatDateLabel,
    formatDateTimeLabel,
    formatLessonLabel,
} from '../lib/utils';
import { CourseInfoStat } from './CourseInfoStat';

interface CourseSummaryTilesProps {
    course: MyCourse;
}

export const CourseSummaryTiles = ({ course }: CourseSummaryTilesProps) => (
    <div className="grid gap-3 md:grid-cols-3">
        <CourseInfoStat
            icon={Calendar}
            label="Start kursu"
            value={formatDateLabel(course.startedAt)}
        />
        <CourseInfoStat
            icon={Clock}
            label="Ostatnia lekcja"
            value={formatDateTimeLabel(course.lastLessonAt)}
        />
        <CourseInfoStat
            icon={Calendar}
            label="Najbliższa lekcja"
            value={formatLessonLabel(course.nextLesson)}
        />
    </div>
);
