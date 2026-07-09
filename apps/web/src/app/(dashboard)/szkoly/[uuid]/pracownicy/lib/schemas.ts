import z from 'zod';

import { availabilityDateExceptionSchema } from '@/lib/availability/schemas';
import { drivingLessonSchema } from '@/lib/lesson/schemas';
import { dateSchema, dateTimeSchema } from '@/lib/schemas/transforms';
import { weeklyAvailabilitySchema } from '@/lib/time';
import { workPermissionsSchema } from '@/lib/work-permissions';

const staffMemberBaseSchema = z.object({
    uuid: z.uuid(),
    firstName: z.string(),
    lastName: z.string(),
    email: z.email(),
    position: z.string(),
    status: z.enum(['ACTIVE', 'INACTIVE']),
    permissions: workPermissionsSchema,
    joinDate: dateSchema,
    schoolUuid: z.uuid(),
});

const appendFullName = <
    T extends { firstName: string; lastName: string; email: string },
>(
    member: T,
) => ({
    ...member,
    fullName: `${member.firstName} ${member.lastName}`.trim() || member.email,
});

export const staffMemberSchema =
    staffMemberBaseSchema.transform(appendFullName);

const staffStudentSummarySchema = z.object({
    uuid: z.uuid(),
    fullName: z.string(),
    email: z.email(),
    category: z.string(),
    courseLabel: z.string(),
    nextLessonAt: dateTimeSchema.nullable(),
});

export const staffMemberDetailsSchema = staffMemberBaseSchema
    .extend({
        phoneNumber: z.string(),
        categories: z.array(z.string()),
        activeStudents: z.array(staffStudentSummarySchema),
        upcomingLessons: z.array(drivingLessonSchema),
        lessonHistory: z.array(drivingLessonSchema),
        weeklyAvailability: weeklyAvailabilitySchema,
        dateExceptions: z.array(availabilityDateExceptionSchema),
    })
    .transform(appendFullName);

export const staffSchema = z.object({
    items: z.array(staffMemberSchema),
    totalCount: z.int(),
    pendingRequestsCount: z.int(),
});

export type StaffMember = z.infer<typeof staffMemberSchema>;
export type StaffMemberDetails = z.infer<typeof staffMemberDetailsSchema>;
export type Staff = z.infer<typeof staffSchema>;
