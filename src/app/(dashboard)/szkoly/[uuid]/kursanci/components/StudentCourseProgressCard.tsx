import type { SchoolStudentDetail } from '../lib/schemas';
import { ProgressSummary } from './ProgressSummary';

interface StudentCourseProgressCardProps {
    progress: SchoolStudentDetail['progress'];
}

export const StudentCourseProgressCard = ({
    progress,
}: StudentCourseProgressCardProps) => (
    <div className="space-y-3 rounded-xl border p-4">
        <h2 className="text-sm font-bold">Postęp kursu</h2>
        <ProgressSummary label="Teoria" value={progress.theory} />
        <ProgressSummary label="Pierwsza pomoc" value={progress.firstAid} />
        <ProgressSummary label="Praktyka" value={progress.practice} />
    </div>
);
