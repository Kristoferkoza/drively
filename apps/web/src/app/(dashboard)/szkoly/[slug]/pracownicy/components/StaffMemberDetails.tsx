import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';

import type { SchoolBranches } from '../../szkola/lib/branches/schemas';
import type {
    StaffMemberDetails as StaffMemberDetailsType,
    StaffMembershipAuditHistory,
} from '../lib/schemas';
import { StaffAvailabilityCard } from './StaffAvailabilityCard';
import { StaffBranchesCard } from './StaffBranchesCard';
import { StaffCertificatesCard } from './StaffCertificatesCard';
import { StaffContactCard } from './StaffContactCard';
import { StaffDateExceptionsCard } from './StaffDateExceptionsCard';
import { StaffLessonsList } from './StaffLessonsList';
import { StaffMembershipHistoryCard } from './StaffMembershipHistoryCard';
import { StaffMembershipStatusCard } from './StaffMembershipStatusCard';
import { StaffPermissionsCard } from './StaffPermissionsCard';
import { StaffStudentsList } from './StaffStudentsList';
import { StaffSummaryTiles } from './StaffSummaryTiles';

interface StaffMemberDetailsProps {
    staff: StaffMemberDetailsType;
    schoolSlug: string;
    branches: SchoolBranches;
    canManagePermissions: boolean;
    canManageAvailability: boolean;
    schedulingOptions: LessonSchedulingOptions | null;
    isSelf: boolean;
    membershipHistory: StaffMembershipAuditHistory | null;
}

export const StaffMemberDetails = ({
    staff,
    schoolSlug,
    branches,
    canManagePermissions,
    canManageAvailability,
    schedulingOptions,
    isSelf,
    membershipHistory,
}: StaffMemberDetailsProps) => (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
            <StaffSummaryTiles staff={staff} />
            <StaffStudentsList
                schoolSlug={schoolSlug}
                students={staff.activeStudents}
            />
            <StaffLessonsList
                title="Nadchodzące lekcje"
                lessons={staff.upcomingLessons}
                emptyText="Brak nadchodzących lekcji dla tego pracownika."
            />
            <StaffLessonsList
                title="Historia lekcji"
                lessons={staff.lessonHistory}
                emptyText="Brak zakończonych lub odwołanych lekcji."
            />
        </div>

        <div className="space-y-4">
            <StaffContactCard staff={staff} />
            <StaffMembershipStatusCard
                schoolSlug={schoolSlug}
                staffUuid={staff.uuid}
                status={staff.membershipStatus}
                canEdit={canManagePermissions}
                isSelf={isSelf}
            />
            <StaffCertificatesCard
                schoolSlug={schoolSlug}
                staffUuid={staff.uuid}
                medicalExamValidUntil={staff.medicalExamValidUntil}
                psychologicalExamValidUntil={staff.psychologicalExamValidUntil}
                instructorLicenceValidUntil={staff.instructorLicenceValidUntil}
                canEdit={canManagePermissions}
            />
            <StaffPermissionsCard
                schoolSlug={schoolSlug}
                staffUuid={staff.uuid}
                permissions={staff.permissions}
                canEdit={canManagePermissions}
                isSelf={isSelf}
            />
            <StaffBranchesCard
                schoolSlug={schoolSlug}
                staffUuid={staff.uuid}
                branches={branches}
                allBranches={staff.allBranches}
                branchUuids={staff.branchUuids}
                canEdit={canManagePermissions}
                isSelf={isSelf}
            />
            {canManagePermissions && (
                <StaffMembershipHistoryCard history={membershipHistory} />
            )}
            <StaffAvailabilityCard
                weeklyAvailability={staff.weeklyAvailability}
            />
            <StaffDateExceptionsCard
                schoolSlug={schoolSlug}
                instructorUuid={staff.uuid}
                dateExceptions={staff.dateExceptions}
                weeklyAvailability={staff.weeklyAvailability}
                upcomingLessons={staff.upcomingLessons}
                schedulingOptions={schedulingOptions}
                canManage={canManageAvailability && !isSelf}
            />
        </div>
    </div>
);
