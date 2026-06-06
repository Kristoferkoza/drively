import { BookOpen, Car, Shield } from 'lucide-react';

import type { MyCourse } from '../lib/schemas';
import { CourseProgressRow } from './CourseProgressRow';

interface CourseProgressCardProps {
    progress: MyCourse['progress'];
}

export const CourseProgressCard = ({ progress }: CourseProgressCardProps) => (
    <div className="space-y-3 rounded-xl border p-4">
        <h2 className="text-sm font-bold">Postęp kursu</h2>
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
