import {
    getSchoolStudentCompletionCertificate,
    getSchoolStudentCompletionPackage,
    getSchoolStudentCourseClosure,
} from '../lib/api/students';
import { StudentClosedCourseCard } from './StudentClosedCourseCard';
import type { StudentDetailTabProps } from './StudentCourseDetails';
import { StudentCourseOverviewTiles } from './StudentCourseOverviewTiles';
import { StudentCourseProgressCard } from './StudentCourseProgressCard';
import { StudentNotesCard } from './StudentNotesCard';
import { StudentRisksCard } from './StudentRisksCard';

export const StudentSummaryTab = async ({
    schoolSlug,
    courseUuid,
    student,
}: StudentDetailTabProps) => {
    const [courseClosure, completionCertificate, completionPackage] =
        await Promise.all([
            getSchoolStudentCourseClosure(schoolSlug, courseUuid),
            getSchoolStudentCompletionCertificate(schoolSlug, courseUuid),
            getSchoolStudentCompletionPackage(schoolSlug, courseUuid),
        ]);

    return (
        <div className="space-y-4">
            {/* A closed course leads with how it ended; risks sit above
                the tiles, since what blocks the course is read before
                its metrics (design mockup 04-karta-kursanta). */}
            <StudentClosedCourseCard
                closure={courseClosure}
                certificate={completionCertificate}
                completionPackage={completionPackage}
                schoolSlug={schoolSlug}
                courseUuid={courseUuid}
            />
            <StudentRisksCard
                risks={student.risks}
                schoolSlug={schoolSlug}
                courseUuid={courseUuid}
            />
            <StudentCourseOverviewTiles student={student} />
            <StudentCourseProgressCard
                progress={student.progress}
                balance={student.practiceBalance}
            />
            <StudentNotesCard schoolNotes={student.schoolNotes} />
        </div>
    );
};
