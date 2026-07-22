import type { StaffMemberDetails as StaffMemberDetailsType } from '../lib/schemas';
import { StaffAvailabilityCard } from './StaffAvailabilityCard';
import { StaffContactCard } from './StaffContactCard';
import { StaffDateExceptionsCard } from './StaffDateExceptionsCard';
import { StaffLessonsList } from './StaffLessonsList';
import { StaffPermissionsCard } from './StaffPermissionsCard';
import { StaffStudentsList } from './StaffStudentsList';
import { StaffSummaryTiles } from './StaffSummaryTiles';

interface StaffMemberDetailsProps {
    staff: StaffMemberDetailsType;
    schoolUuid: string;
    canManagePermissions: boolean;
    isSelf: boolean;
}

export const StaffMemberDetails = ({
    staff,
    schoolUuid,
    canManagePermissions,
    isSelf,
}: StaffMemberDetailsProps) => (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
            <StaffSummaryTiles staff={staff} />
            <StaffStudentsList
                schoolUuid={schoolUuid}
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
            <StaffPermissionsCard
                schoolUuid={schoolUuid}
                staffUuid={staff.uuid}
                permissions={staff.permissions}
                canEdit={canManagePermissions}
                isSelf={isSelf}
            />
            <StaffAvailabilityCard
                weeklyAvailability={staff.weeklyAvailability}
            />
            <StaffDateExceptionsCard dateExceptions={staff.dateExceptions} />
        </div>
    </div>
);
