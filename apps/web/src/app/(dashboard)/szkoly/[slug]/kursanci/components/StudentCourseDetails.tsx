import { CourseReadinessCard } from '@/components/course-readiness/CourseReadinessCard';

import type { CourseReadiness } from '@/lib/course-readiness/schemas';
import { formatDate } from '@/lib/formatters/date';
import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';
import type { EnrollmentDocumentationCardResponse } from '@/lib/lesson/schemas/documentation-export';
import { schoolRoutes } from '@/lib/routes';
import type { Forbidden } from '@/server';
import type { FormState } from '@/types/form-state';

import { DocumentActionsDialog } from '../dokumenty/components/DocumentActionsDialog';
import type { StudentDetailTabValue } from '../lib/constants';
import type {
    SchoolStudentDetail,
    StudentInstructorOption,
} from '../lib/schemas';
import type { CompletionCertificateState } from '../lib/schemas/completion-certificate';
import {
    getClosureWarnings,
    type CompletionPackage,
} from '../lib/schemas/completion-package';
import type { CourseClosureState } from '../lib/schemas/course-closure';
import type { CourseInstallmentSummary } from '../lib/schemas/installment';
import type { TheoryPracticeSignal } from '../lib/schemas/theory-practice';
import { StudentClosedCourseCard } from './StudentClosedCourseCard';
import { StudentCompletionCertificateCard } from './StudentCompletionCertificateCard';
import { StudentCompletionPackageCard } from './StudentCompletionPackageCard';
import { StudentCourseClosureCard } from './StudentCourseClosureCard';
import { StudentCourseCompletionSection } from './StudentCourseCompletionSection';
import { StudentCourseExamsCard } from './StudentCourseExamsCard';
import { StudentCourseOverviewTiles } from './StudentCourseOverviewTiles';
import { StudentCoursePaymentsCard } from './StudentCoursePaymentsCard';
import { StudentCourseProgressCard } from './StudentCourseProgressCard';
import { StudentCourseRecentLessonsCard } from './StudentCourseRecentLessonsCard';
import { StudentDetailsSummaryCard } from './StudentDetailsSummaryCard';
import { StudentDetailsTabNav } from './StudentDetailsTabNav';
import { StudentDocumentationCard } from './StudentDocumentationCard';
import { StudentInstallmentsCard } from './StudentInstallmentsCard';
import { StudentInstructorCard } from './StudentInstructorCard';
import { StudentInvitationButton } from './StudentInvitationButton';
import { StudentLessonSummaryCard } from './StudentLessonSummaryCard';
import { StudentNotesCard } from './StudentNotesCard';
import { StudentPracticeBalanceCard } from './StudentPracticeBalanceCard';
import { StudentPracticeHoursDialog } from './StudentPracticeHoursDialog';
import { StudentRisksCard } from './StudentRisksCard';
import { StudentTheoryAccessDialog } from './StudentTheoryAccessDialog';
import { StudentTheoryAccessRevokeButton } from './StudentTheoryAccessRevokeButton';
import { StudentTheoryPracticeCard } from './StudentTheoryPracticeCard';
import { StudentTimelineCard } from './StudentTimelineCard';

interface StudentCourseDetailsProps {
    schoolSlug: string;
    courseUuid: string;
    activeTab: StudentDetailTabValue;
    student: SchoolStudentDetail;
    readiness: CourseReadiness;
    canManageReadiness: boolean;
    canManageDocuments: boolean;
    canManageInstructor?: boolean;
    canManageLessons?: boolean;
    openSchedulingOnMount?: boolean;
    installments?: CourseInstallmentSummary | null;
    completionPackage?: CompletionPackage | null;
    theoryPractice?: TheoryPracticeSignal | null;
    canOpenChat?: boolean;
    instructorOptions?: StudentInstructorOption[];
    lessonSchedulingOptions?: LessonSchedulingOptions | null;
    documentationCard: EnrollmentDocumentationCardResponse | Forbidden | null;
    completionCertificate: CompletionCertificateState | null;
    courseClosure: CourseClosureState | null;
    canCloseCourse?: boolean;
    updateReadinessAction: (
        prev: FormState,
        formData: FormData,
    ) => Promise<FormState>;
}

export const StudentCourseDetails = ({
    schoolSlug,
    courseUuid,
    activeTab,
    student,
    readiness,
    canManageReadiness,
    canManageDocuments,
    canManageInstructor = false,
    canManageLessons = false,
    openSchedulingOnMount = false,
    installments = null,
    completionPackage = null,
    theoryPractice = null,
    canOpenChat = false,
    instructorOptions = [],
    lessonSchedulingOptions = null,
    documentationCard,
    completionCertificate,
    courseClosure,
    canCloseCourse = false,
    updateReadinessAction,
}: StudentCourseDetailsProps) => (
    <div className="space-y-4">
        <StudentDetailsSummaryCard
            schoolSlug={schoolSlug}
            courseUuid={courseUuid}
            student={student}
            canOpenChat={canOpenChat}
            canManageStudents={canManageReadiness}
        />

        <div className="flex flex-wrap items-center gap-2">
            {/* only while nobody has used the account the school made.
                Afterwards the password is the learner's business, not ours. */}
            {canManageReadiness && !student.accountActivated && (
                <StudentInvitationButton
                    schoolSlug={schoolSlug}
                    courseUuid={courseUuid}
                />
            )}

            {/* theory for somebody who paid the school, not Drively, and the
                way back for a mistyped date or a learner who walked away. */}
            {canManageReadiness && (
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
            {activeTab === 'podsumowanie' && (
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
            )}

            {activeTab === 'instruktor' && (
                <StudentInstructorCard
                    schoolSlug={schoolSlug}
                    courseUuid={courseUuid}
                    instructor={student.instructor}
                    waitEstimate={student.waitEstimate}
                    assignmentHistory={student.instructorAssignmentHistory}
                    assignmentProposals={student.instructorAssignmentProposals}
                    instructorOptions={instructorOptions}
                    canManageInstructor={canManageInstructor}
                />
            )}

            {activeTab === 'lekcje' && (
                <div className="grid gap-4 xl:grid-cols-[0.8fr_1.2fr]">
                    <div className="space-y-4">
                        <StudentLessonSummaryCard lessons={student.lessons} />
                        <StudentPracticeBalanceCard
                            balance={student.practiceBalance}
                            action={
                                canManageReadiness &&
                                !courseClosure?.closedAt ? (
                                    <StudentPracticeHoursDialog
                                        schoolSlug={schoolSlug}
                                        courseUuid={courseUuid}
                                    />
                                ) : undefined
                            }
                        />
                        <StudentDocumentationCard
                            schoolSlug={schoolSlug}
                            courseUuid={courseUuid}
                            card={documentationCard}
                        />
                    </div>
                    <StudentCourseRecentLessonsCard
                        schoolSlug={schoolSlug}
                        student={student}
                        schedulingOptions={lessonSchedulingOptions}
                        installments={installments}
                        openSchedulingOnMount={openSchedulingOnMount}
                        canManageLessons={canManageLessons}
                        canInviteStudents={canManageReadiness}
                    />
                </div>
            )}

            {activeTab === 'formalnosci' && (
                <div className="space-y-4">
                    <CourseReadinessCard
                        readiness={readiness}
                        editable={canManageReadiness}
                        viewerIsLearner={false}
                        formAction={
                            canManageReadiness
                                ? updateReadinessAction
                                : undefined
                        }
                        documentAction={
                            canManageDocuments
                                ? (document) => (
                                      <DocumentActionsDialog
                                          schoolSlug={schoolSlug}
                                          document={document}
                                          description={student.fullName}
                                      />
                                  )
                                : undefined
                        }
                    />
                    <StudentCoursePaymentsCard payments={student.payments} />
                    <StudentInstallmentsCard
                        summary={installments}
                        schoolSlug={schoolSlug}
                        courseUuid={courseUuid}
                        canManage={canManageReadiness}
                    />
                    <StudentCourseExamsCard exams={student.exams} />
                    <StudentTheoryPracticeCard signal={theoryPractice} />
                    <StudentCourseCompletionSection
                        certificateState={completionCertificate}
                        closedAt={courseClosure?.closedAt ?? null}
                    >
                        <StudentCompletionCertificateCard
                            state={completionCertificate}
                            schoolSlug={schoolSlug}
                            courseUuid={courseUuid}
                        />
                        <StudentCompletionPackageCard
                            packageState={completionPackage}
                            schoolSlug={schoolSlug}
                            courseUuid={courseUuid}
                        />
                        <StudentCourseClosureCard
                            state={courseClosure}
                            schoolSlug={schoolSlug}
                            courseUuid={courseUuid}
                            canClose={canCloseCourse}
                            completionRequirements={
                                completionCertificate?.requirements ?? []
                            }
                            closureWarnings={getClosureWarnings(
                                completionPackage,
                            )}
                        />
                    </StudentCourseCompletionSection>
                </div>
            )}

            {activeTab === 'historia' && (
                <StudentTimelineCard timeline={student.timeline} />
            )}
        </StudentDetailsTabNav>
    </div>
);
