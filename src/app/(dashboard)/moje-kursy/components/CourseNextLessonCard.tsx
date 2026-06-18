import { BookOpen, Calendar, Car, MapPin } from 'lucide-react';

import type { DrivingLesson } from '@/lib/lesson/schemas';

import { formatLessonLabel } from '../lib/utils';
import { CourseInfoStat } from './CourseInfoStat';

interface CourseNextLessonCardProps {
    lesson: DrivingLesson | null;
}

export const CourseNextLessonCard = ({ lesson }: CourseNextLessonCardProps) => {
    if (!lesson) return null;

    return (
        <div className="rounded-xl border p-4">
            <h2 className="text-sm font-bold">Najbliższa lekcja</h2>
            <div className="mt-3 grid gap-3 text-sm md:grid-cols-2">
                <CourseInfoStat
                    icon={Calendar}
                    label="Termin"
                    value={formatLessonLabel(lesson)}
                />
                <CourseInfoStat
                    icon={Car}
                    label="Pojazd"
                    value={lesson.vehicleName}
                />
                <CourseInfoStat
                    icon={BookOpen}
                    label="Temat"
                    value={lesson.topicLabel}
                />
                {lesson.startLocation ? (
                    <CourseInfoStat
                        icon={MapPin}
                        label="Start"
                        value={lesson.startLocation}
                    />
                ) : null}
            </div>
        </div>
    );
};
