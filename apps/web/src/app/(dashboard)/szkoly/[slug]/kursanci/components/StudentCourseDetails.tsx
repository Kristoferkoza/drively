import type { ReactNode } from 'react';

import { formatDate } from '@/lib/formatters/date';
import { schoolRoutes } from '@/lib/routes';

import type { SchoolAccess } from '../../lib/access';
import type { SchoolStudentDetail } from '../lib/schemas';
import { StudentDetailsSummaryCard } from './StudentDetailsSummaryCard';
import { StudentDetailsTabNav } from './StudentDetailsTabNav';
import { StudentInvitationButton } from './StudentInvitationButton';
import { StudentTheoryAccessDialog } from './StudentTheoryAccessDialog';
import { StudentTheoryAccessRevokeButton } from './StudentTheoryAccessRevokeButton';

/** What every tab of the student card gets; anything else a tab fetches itself. */
export interface StudentDetailTabProps {
    schoolSlug: string;
    courseUuid: string;
    student: SchoolStudentDetail;
    access: SchoolAccess;
    openSchedulingOnMount: boolean;
}

export const StudentCourseDetails = ({
    schoolSlug,
    courseUuid,
    student,
    access,
    children,
}: Pick<
    StudentDetailTabProps,
    'schoolSlug' | 'courseUuid' | 'student' | 'access'
> & { children: ReactNode }) => (
    <div className="space-y-4">
        <StudentDetailsSummaryCard
            schoolSlug={schoolSlug}
            courseUuid={courseUuid}
            student={student}
            canOpenChat={access.canManageStudents || access.canTeachLessons}
            canManageStudents={access.canManageStudents}
        />

        <div className="flex flex-wrap items-center gap-2">
            {/* only while nobody has used the account the school made.
                Afterwards the password is the learner's business, not ours. */}
            {access.canManageStudents && !student.accountActivated && (
                <StudentInvitationButton
                    schoolSlug={schoolSlug}
                    courseUuid={courseUuid}
                />
            )}

            {/* theory for somebody who paid the school, not Drively, and the
                way back for a mistyped date or a learner who walked away. */}
            {access.canManageStudents && (
                <>
                    <StudentTheoryAccessDialog
                        schoolSlug={schoolSlug}
                        courseUuid={courseUuid}
                        activeUntil={student.theoryAccessUntil}
                    />
                    {student.theoryAccessUntil && (
                        <StudentTheoryAccessRevokeButton
                            schoolSlug={schoolSlug}
                            courseUuid={courseUuid}
                        />
                    )}
                </>
            )}
            {student.theoryAccessUntil && (
                <span className="text-muted-foreground text-sm">
                    Teoria otwarta przez szkołę do{' '}
                    {formatDate(student.theoryAccessUntil)}
                </span>
            )}
        </div>

        <StudentDetailsTabNav
            baseHref={schoolRoutes.student.format({ schoolSlug, courseUuid })}
        >
            {children}
        </StudentDetailsTabNav>
    </div>
);
