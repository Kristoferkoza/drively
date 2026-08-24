import z from 'zod';

import { availabilityDateExceptionSchema } from '@/lib/availability/schemas';
import { drivingLessonSchema } from '@/lib/lesson/schemas';
import { dateSchema, dateTimeSchema } from '@/lib/schemas/transforms';
import { weeklyAvailabilitySchema } from '@/lib/time';
import { workPermissionsSchema } from '@/lib/work-permissions';

// The row carries no school identifier: a staff list is single-school, and the
// pages that link out of it already hold the slug from their own route. The
// backend still sends schoolUuid; it is simply ignored here. It also still
// sends the free-text `position` field (the mobile staff card reads it), but
// the panel derives the displayed role from permissions instead
// (`roleLabel`, QA-WEB-036), so `position` is not validated here.
const staffMemberBaseSchema = z.object({
    uuid: z.uuid(),
    firstName: z.string(),
    lastName: z.string(),
    email: z.email(),
    roleLabel: z.string(),
    status: z.enum(['ACTIVE', 'INACTIVE']),
    permissions: workPermissionsSchema,
    joinDate: dateSchema,
});

const appendFullName = <
    T extends { firstName: string; lastName: string; email?: string },
>(
    member: T,
) => ({
    ...member,
    fullName:
        `${member.firstName} ${member.lastName}`.trim() || member.email || '',
});

const staffMemberSchema = staffMemberBaseSchema.transform(appendFullName);

const staffStudentSummarySchema = z.object({
    uuid: z.uuid(),
    fullName: z.string(),
    email: z.email(),
    category: z.string(),
    courseLabel: z.string(),
    nextLessonAt: dateTimeSchema.nullable(),
});

// The raw transition-matrix value (QA-WEB-037), not the ACTIVE/INACTIVE label
// `status` collapses to. The card that ends a membership needs to tell
// "suspended" (reversible) from "revoked" (terminal) apart to offer the right
// actions; the list's collapsed label is a separate concern (QA-WEB-041).
const membershipStatusSchema = z.enum([
    'invited',
    'pending',
    'active',
    'suspended',
    'revoked',
]);

export const staffMemberDetailsSchema = staffMemberBaseSchema
    .extend({
        phoneNumber: z.string(),
        categories: z.array(z.string()),
        // L26-KAD-01: the dates an instructor stops being allowed to teach on.
        medicalExamValidUntil: dateSchema.nullable(),
        psychologicalExamValidUntil: dateSchema.nullable(),
        instructorLicenceValidUntil: dateSchema.nullable(),
        allBranches: z.boolean(),
        branchUuids: z.array(z.uuid()),
        activeStudents: z.array(staffStudentSummarySchema),
        upcomingLessons: z.array(drivingLessonSchema),
        lessonHistory: z.array(drivingLessonSchema),
        weeklyAvailability: weeklyAvailabilitySchema,
        dateExceptions: z.array(availabilityDateExceptionSchema),
        membershipStatus: membershipStatusSchema,
    })
    .transform(appendFullName);

export const staffSchema = z.object({
    items: z.array(staffMemberSchema),
    totalCount: z.int(),
    pendingRequestsCount: z.int(),
});

const staffWorkloadRowSchema = z
    .object({
        uuid: z.uuid(),
        firstName: z.string(),
        lastName: z.string(),
        categories: z.array(z.string()),
        queueCount: z.int(),
        availableHours: z.number(),
        scheduledHours: z.number(),
        freeHours: z.number(),
    })
    .transform(appendFullName);

export const staffWorkloadSchema = z.object({
    weekStart: z.string(),
    weekEnd: z.string(),
    items: z.array(staffWorkloadRowSchema),
});

export type StaffMember = z.infer<typeof staffMemberSchema>;
export type StaffMemberDetails = z.infer<typeof staffMemberDetailsSchema>;
export type MembershipStatus = z.infer<typeof membershipStatusSchema>;
export type Staff = z.infer<typeof staffSchema>;
export type StaffWorkloadRow = z.infer<typeof staffWorkloadRowSchema>;
export type StaffWorkload = z.infer<typeof staffWorkloadSchema>;
