// src/lib/me/schemas.ts
import { z } from 'zod';

import { dateTimeSchema } from '@/lib/schemas/transforms';

export const SchoolRoleSchema = z.enum(['MANAGER', 'STAFF', 'INSTRUCTOR']);
export type SchoolRole = z.infer<typeof SchoolRoleSchema>;

export const VerificationStatusSchema = z.enum([
    'NONE',
    'PENDING',
    'VERIFIED',
    'REJECTED',
    'SUSPENDED',
]);
export type VerificationStatus = z.infer<typeof VerificationStatusSchema>;

export const HomeLayoutSchema = z.enum([
    'AUTO', // Let FE decide based on context
    'WORK', // Prioritize school/work sections
    'LEARN', // Prioritize theory/practice
    'EDUCATION_OFFER', // Prioritize education offer
]);
export type HomeLayout = z.infer<typeof HomeLayoutSchema>;

/**
 * Capabilities for a given school context.
 * FE should rely on these flags rather than mapping roles directly.
 */
export const SchoolCapabilitiesSchema = z.object({
    canViewSchoolDashboard: z.boolean(),
    canManageSchoolSettings: z.boolean(),
    canManageMemberships: z.boolean(),

    canManageCourses: z.boolean(),
    canManageEnrollments: z.boolean(),

    canManageSchedule: z.boolean(),
    canViewInstructorSchedule: z.boolean(),

    canTeach: z.boolean(),
    canMarkLessonsDone: z.boolean(),

    canViewFinances: z.boolean(),
    canManagePayments: z.boolean(),
});

export type SchoolCapabilities = z.infer<typeof SchoolCapabilitiesSchema>;

export const SchoolMeItemSchema = z.object({
    id: z.number().int(),
    name: z.string().min(1),
    city: z.string().min(1).optional(),

    /**
     * Public join code for the school. Consider returning it only if the user
     * has permissions to manage memberships.
     */
    joinCode: z.string().length(10).optional(),
    canViewJoinCode: z.boolean().optional(),

    roles: z.array(SchoolRoleSchema),
    capabilities: SchoolCapabilitiesSchema,
});

export const SchoolJoinRequestStatusSchema = z.enum([
    'PENDING',
    'APPROVED',
    'REJECTED',
    'CANCELED',
]);

export const SchoolJoinRequestSchema = z.object({
    schoolId: z.number().int(),
    schoolName: z.string().min(1),
    status: SchoolJoinRequestStatusSchema,
    createdAt: z.string().datetime(),
});

export const InstructorVerificationSchema = z.object({
    status: VerificationStatusSchema,
    submittedAt: dateTimeSchema.nullable(),
    verifiedAt: dateTimeSchema.nullable(),
    rejectedReason: z.string().nullable(),

    /**
     * E.g. license/registry identifier. Nullable if user hasn't provided it yet.
     */
    identifier: z.string().min(3).nullable(),
});

export const MeSchema = z.object({
    serverTime: z.string().datetime(),

    user: z.object({
        id: z.number().int(),
        email: z.email(),
        fullName: z.string().min(1).nullable(),
        isPlatformAdmin: z.boolean(),
    }),

    uiPrefs: z.object({
        homeLayout: HomeLayoutSchema,
        hideLearningSection: z.boolean(),

        /**
         * UI opt-in / intent (NOT an authorization source).
         * Authorization comes from verification + assignments.
         */
        optInPublishEducationOffer: z.boolean(),

        activeSchoolId: z.number().int().nullable(),
    }),

    global: z.object({
        canLearnTheory: z.boolean(),

        // “Education offer” is intentionally neutral (not “shop”).
        canBrowseEducationOffer: z.boolean(),
        canPurchaseEducationOffer: z.boolean(),

        /**
         * Should be computed server-side:
         * optInPublishEducationOffer && instructorVerification.status === 'VERIFIED'
         */
        canPublishEducationOffer: z.boolean(),

        professionalVerification: z.object({
            instructor: InstructorVerificationSchema,
        }),
    }),

    notifications: z.object({
        unreadCount: z.number().int().min(0),
    }),

    learning: z.object({
        theoryStreakDays: z.number().int().min(0),
        theoryProgressPercent: z.number().min(0).max(100),

        enrollmentsCount: z.number().int().min(0),
        activeEnrollmentsCount: z.number().int().min(0),
    }),

    schools: z.object({
        count: z.number().int().min(0),
        activeSchoolId: z.number().int().nullable(),
        items: z.array(SchoolMeItemSchema),
    }),

    requests: z.object({
        schoolJoinRequestsPending: z.array(SchoolJoinRequestSchema),
    }),
});

export type Me = z.infer<typeof MeSchema>;
