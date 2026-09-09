import z from 'zod';

import { availabilityDateExceptionSchema } from '@/lib/availability/schemas';
import { drivingLessonSchema } from '@/lib/lesson/schemas';
import { dateSchema, dateTimeSchema } from '@/lib/schemas/transforms';
import { weeklyAvailabilitySchema } from '@/lib/time';
import { dataScopeSchema, workPermissionsSchema } from '@/lib/work-permissions';

// No school identifier on the row: a staff list is single-school and the pages
// linking out of it hold the slug already. `position` is still sent for the
// mobile card, but the panel derives `roleLabel` from permissions instead.
const staffMemberBaseSchema = z.object({
    uuid: z.uuid(),
    firstName: z.string(),
    lastName: z.string(),
    email: z.email(),
    dataScope: dataScopeSchema,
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

// The raw transition-matrix value, not the collapsed ACTIVE/INACTIVE label: the
// card ending a membership has to tell suspended from revoked.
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
        // The dates an instructor stops being allowed to teach on.
        medicalExamValidUntil: dateSchema.nullable(),
        psychologicalExamValidUntil: dateSchema.nullable(),
        instructorLicenceValidUntil: dateSchema.nullable(),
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

// A permission map as recorded on an audit entry, not the live shape: the trail
// must keep reading a row written under a key the product has since renamed, so
// it is a plain string-keyed record.
const staffMembershipAuditPermissionsSchema = z
    .record(z.string(), z.boolean())
    .nullable();

const staffMembershipAuditEntrySchema = z.object({
    uuid: z.uuid(),
    action: z.enum(['STATE_CHANGED', 'PERMISSIONS_CHANGED']),
    actionLabel: z.string(),
    actorName: z.string(),
    fromStatus: z.string(),
    fromStatusLabel: z.string(),
    toStatus: z.string(),
    toStatusLabel: z.string(),
    fromPermissions: staffMembershipAuditPermissionsSchema,
    toPermissions: staffMembershipAuditPermissionsSchema,
    reason: z.string(),
    createdAt: dateTimeSchema,
});

export const staffMembershipAuditHistorySchema = z.object({
    items: z.array(staffMembershipAuditEntrySchema),
    totalCount: z.int(),
});

export type StaffMember = z.infer<typeof staffMemberSchema>;
export type StaffMemberDetails = z.infer<typeof staffMemberDetailsSchema>;
export type MembershipStatus = z.infer<typeof membershipStatusSchema>;
export type Staff = z.infer<typeof staffSchema>;
export type StaffWorkloadRow = z.infer<typeof staffWorkloadRowSchema>;
export type StaffWorkload = z.infer<typeof staffWorkloadSchema>;
export type StaffMembershipAuditEntry = z.infer<
    typeof staffMembershipAuditEntrySchema
>;
export type StaffMembershipAuditHistory = z.infer<
    typeof staffMembershipAuditHistorySchema
>;

// The access card's vocabulary. Validated like every other payload: a control
// drawn from an unchecked shape is a control that can silently stop matching
// the gate behind it.
const permissionPairSchema = z.object({
    key: z.string(),
    label: z.string(),
    viewKey: z.string(),
    manageKey: z.string(),
});

const permissionFlagSchema = z.object({ key: z.string(), label: z.string() });

export const permissionCatalogSchema = z.object({
    groups: z.array(
        z.object({
            key: z.string(),
            label: z.string(),
            pairs: z.array(permissionPairSchema),
            flags: z.array(permissionFlagSchema),
        }),
    ),
    implications: z.array(
        z.object({
            when: z.string(),
            group: z.string(),
            label: z.string(),
            via: z.string(),
        }),
    ),
    // Carried by the catalog so the branches arrive under the same key that opens
    // the card. Read from the branch endpoint they were gated on school settings,
    // and a 403 fell back to an empty list reading as no branches.
    branches: z.array(z.object({ uuid: z.uuid(), name: z.string() })),
});
