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
    canViewStudents: boolean;
    canViewLessons: boolean;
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
    canViewStudents,
    canViewLessons,
    schedulingOptions,
    isSelf,
    membershipHistory,
}: StaffMemberDetailsProps) => (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
            <StaffSummaryTiles
                staff={staff}
                canViewStudents={canViewStudents}
                canViewLessons={canViewLessons}
            />
            {/* Without the key the backend sends empty lists, which must not read as "no students". */}
            {canViewStudents && (
                <StaffStudentsList
                    schoolSlug={schoolSlug}
                    students={staff.activeStudents}
                />
            )}
            {canViewLessons && (
                <>
                    <StaffLessonsList
                        title="Nadchodzące jazdy"
                        lessons={staff.upcomingLessons}
                        emptyText="Nadchodzące jazdy tej osoby pojawią się tutaj po zaplanowaniu."
                    />
                    <StaffLessonsList
                        title="Historia jazd"
                        lessons={staff.lessonHistory}
                        emptyText="Zakończone i odwołane jazdy tej osoby pojawią się tutaj."
                    />
                </>
            )}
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
                updatedAt={staff.updatedAt}
                categoryOptions={categoryOptions}
                canEdit={canManageStaff}
            />
            <StaffCertificatesCard
                schoolSlug={schoolSlug}
                staffUuid={staff.uuid}
                medicalExamValidUntil={staff.medicalExamValidUntil}
                psychologicalExamValidUntil={staff.psychologicalExamValidUntil}
                instructorLicenceValidUntil={staff.instructorLicenceValidUntil}
                updatedAt={staff.updatedAt}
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
                    updatedAt={staff.updatedAt}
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
                schedulingOptions={schedulingOptions}
                canManage={canManageAvailability && !isSelf}
                canManageLessons={canManageLessons}
            />
        </div>
    </div>
);
