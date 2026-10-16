import z from 'zod';

import { availabilityDateExceptionSchema } from '@/lib/availability/schemas';
import { formatFullName } from '@/lib/formatters/name';
import { drivingLessonSchema } from '@/lib/lesson/schemas';
import { paginatedSchema } from '@/lib/pagination';
import { dateSchema, dateTimeSchema } from '@/lib/schemas/transforms';
import { weeklyAvailabilitySchema } from '@/lib/time';
import { dataScopeSchema, workPermissionsSchema } from '@/lib/work-permissions';

// The raw transition-matrix value, not the collapsed `isActive` flag: the
// list and the card both tell a suspension from an ended membership.
const membershipStatusSchema = z.enum([
    'invited',
    'pending',
    'active',
    'suspended',
    'revoked',
]);

// No school identifier on the row: a staff list is single-school and the pages
// linking out of it hold the slug already. `position` is still sent for the
// mobile card, but the panel derives `roleLabel` from permissions instead.
const staffMemberBaseSchema = z.object({
    uuid: z.uuid(),
    firstName: z.string(),
    lastName: z.string(),
    email: z.email(),
    dataScope: dataScopeSchema,
    isActive: z.boolean(),
    membershipStatus: membershipStatusSchema,
    permissions: workPermissionsSchema,
    joinDate: dateSchema,
    // The dates an instructor stops being allowed to teach on.
    medicalExamValidUntil: dateSchema.nullable(),
    psychologicalExamValidUntil: dateSchema.nullable(),
    instructorLicenceValidUntil: dateSchema.nullable(),
});

const appendFullName = <
    T extends { firstName: string; lastName: string; email?: string },
>(
    member: T,
) => ({
    ...member,
    fullName: formatFullName(member, member.email),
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

export const staffMemberDetailsSchema = staffMemberBaseSchema
    .extend({
        phoneNumber: z.string(),
        categories: z.array(z.string()),
        instructorRecordNumber: z.string(),
        branchUuids: z.array(z.uuid()),
        updatedAt: dateTimeSchema,
        // Whole counts; the two lists beside them are a preview of eight.
        activeStudentsCount: z.int().nonnegative(),
        activeStudents: z.array(staffStudentSummarySchema),
        upcomingLessonsCount: z.int().nonnegative(),
        upcomingLessons: z.array(drivingLessonSchema),
        lessonHistory: z.array(drivingLessonSchema),
        weeklyAvailability: weeklyAvailabilitySchema,
        dateExceptions: z.array(availabilityDateExceptionSchema),
    })
    .transform(appendFullName);

// What the teaching dialog holds; the backend checks each code against the
// active categories, so the form only trims and caps the number.
export const staffTeachingFormSchema = z.object({
    schoolSlug: z.string().min(1),
    staffUuid: z.string().min(1),
    categories: z.array(z.string()),
    instructorRecordNumber: z
        .string()
        .trim()
        .max(64, 'Numer ewidencyjny może mieć najwyżej 64 znaki.'),
    expectedUpdatedAt: z.iso.datetime({ offset: true }),
});

export type StaffTeachingInput = z.infer<typeof staffTeachingFormSchema>;

export const staffSchema = paginatedSchema(staffMemberSchema).extend({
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

// The categories and record number as an audit entry recorded them.
const staffMembershipAuditTeachingSchema = z
    .object({
        categories: z.array(z.string()),
        instructorRecordNumber: z.string(),
    })
    .nullable();

const staffMembershipAuditEntrySchema = z.object({
    uuid: z.uuid(),
    action: z.enum([
        'STATE_CHANGED',
        'PERMISSIONS_CHANGED',
        'TEACHING_CHANGED',
    ]),
    actionLabel: z.string(),
    actorName: z.string(),
    fromStatus: z.string(),
    fromStatusLabel: z.string(),
    toStatus: z.string(),
    toStatusLabel: z.string(),
    fromPermissions: staffMembershipAuditPermissionsSchema,
    toPermissions: staffMembershipAuditPermissionsSchema,
    fromTeaching: staffMembershipAuditTeachingSchema,
    toTeaching: staffMembershipAuditTeachingSchema,
    reason: z.string(),
    createdAt: dateTimeSchema,
});

export const staffMembershipAuditHistorySchema = paginatedSchema(
    staffMembershipAuditEntrySchema,
);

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
