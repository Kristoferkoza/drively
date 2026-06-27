import { BookOpen, Car, Shield } from 'lucide-react';

import type { MyCourse } from '../lib/schemas';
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
        <CourseProgressRow
            icon={Car}
            label="Praktyka"
            progress={progress.practice}
        />
    </div>
);
