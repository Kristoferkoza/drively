import { BookOpen } from 'lucide-react';

import type { MyCourse } from '../lib/schemas';
import { getCombinedTheoryProgress } from '../lib/utils';
import { CoursePracticeProgressRow } from './CoursePracticeProgressRow';
import { CourseProgressRow } from './CourseProgressRow';

interface CourseProgressCardProps {
    progress: MyCourse['progress'];
}

export const CourseProgressCard = ({ progress }: CourseProgressCardProps) => (
    <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
        <CourseProgressRow
            icon={BookOpen}
            label="Teoria"
            progress={getCombinedTheoryProgress(
                progress.theory,
                progress.firstAid,
            )}
            // QA-WEB-086: first aid is a legal subset of theory hours, not a
            // separate block next to it, so it is named here instead of
            // getting a third, sibling progress bar.
            caption={`w tym pierwsza pomoc: ${progress.firstAid.done}/${progress.firstAid.required} godz.`}
        />
        <CoursePracticeProgressRow progress={progress.practice} />
    </div>
);
