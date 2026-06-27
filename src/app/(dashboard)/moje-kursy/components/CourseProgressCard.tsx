import { BookOpen, Shield } from 'lucide-react';

import type { MyCourse } from '../lib/schemas';
import { CoursePracticeProgressRow } from './CoursePracticeProgressRow';
import { CourseProgressRow } from './CourseProgressRow';

interface CourseProgressCardProps {
    progress: MyCourse['progress'];
}

export const CourseProgressCard = ({ progress }: CourseProgressCardProps) => (
    <div className="grid gap-x-6 gap-y-5 sm:grid-cols-3">
        <CourseProgressRow
            icon={BookOpen}
            label="Teoria"
            progress={progress.theory}
        />
        <CourseProgressRow
            icon={Shield}
            label="Pierwsza pomoc"
            progress={progress.firstAid}
        />
        <CoursePracticeProgressRow progress={progress.practice} />
    </div>
);
