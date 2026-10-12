import type { LicenseCategory } from '@/lib/category';
import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';

import type {
    StaffMemberDetails as StaffMemberDetailsType,
    StaffMembershipAuditHistory,
} from '../lib/schemas';
import type { PermissionCatalog } from '../lib/types';
import { StaffAccessCard } from './StaffAccessCard';
import { StaffAvailabilityCard } from './StaffAvailabilityCard';
import { StaffCertificatesCard } from './StaffCertificatesCard';
import { StaffContactCard } from './StaffContactCard';
import { StaffDateExceptionsCard } from './StaffDateExceptionsCard';
import { StaffLessonsList } from './StaffLessonsList';
import { StaffMembershipHistoryCard } from './StaffMembershipHistoryCard';
import { StaffMembershipStatusCard } from './StaffMembershipStatusCard';
import { StaffStudentsList } from './StaffStudentsList';
import { StaffSummaryTiles } from './StaffSummaryTiles';
import { StaffTeachingCard } from './StaffTeachingCard';

interface StaffMemberDetailsProps {
    staff: StaffMemberDetailsType;
    schoolSlug: string;
    canManagePermissions: boolean;
    canManageStaff: boolean;
    categoryOptions: LicenseCategory[];
    catalog: PermissionCatalog | null;
    canManageAvailability: boolean;
    canManageLessons: boolean;
    schedulingOptions: LessonSchedulingOptions | null;
    isSelf: boolean;
    membershipHistory: StaffMembershipAuditHistory | null;
}

export const StaffMemberDetails = ({
    staff,
    schoolSlug,
    catalog,
    canManagePermissions,
    canManageStaff,
    categoryOptions,
    canManageAvailability,
    canManageLessons,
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
                emptyText="Nadchodzące jazdy tej osoby pojawią się tutaj po zaplanowaniu."
            />
            <StaffLessonsList
                title="Historia lekcji"
                lessons={staff.lessonHistory}
                emptyText="Zakończone i odwołane jazdy tej osoby pojawią się tutaj."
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
            <StaffTeachingCard
                schoolSlug={schoolSlug}
                staffUuid={staff.uuid}
                categories={staff.categories}
                instructorRecordNumber={staff.instructorRecordNumber}
                categoryOptions={categoryOptions}
                canEdit={canManageStaff}
            />
            <StaffCertificatesCard
                schoolSlug={schoolSlug}
                staffUuid={staff.uuid}
                medicalExamValidUntil={staff.medicalExamValidUntil}
                psychologicalExamValidUntil={staff.psychologicalExamValidUntil}
                instructorLicenceValidUntil={staff.instructorLicenceValidUntil}
                canEdit={canManagePermissions}
            />
            {catalog && (
                <StaffAccessCard
                    schoolSlug={schoolSlug}
                    staffUuid={staff.uuid}
                    permissions={staff.permissions}
                    dataScope={staff.dataScope}
                    catalog={catalog}
                    branchUuids={staff.branchUuids}
                    canEdit={canManagePermissions}
                    isSelf={isSelf}
                />
            )}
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
                canManageLessons={canManageLessons}
            />
        </div>
    </div>
);
