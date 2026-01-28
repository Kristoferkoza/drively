import z from 'zod';

import { licenseCategoryCodeSchema } from '../category';
import { gearboxSchema } from '../schemas/gearbox';
import { languageSchema } from '../schemas/language';

/** 1) Normalizacja oferty */
const courseVariantSchema = z.enum([
    'standard', // podstawowy
    'extended', // plus/rozszerzony (np. więcej wsparcia/godzin w pakiecie)
    'express', // przyspieszony
    'individual', // indywidualny
    'vip', // premium/priorytet
]);

const theoryModeSchema = z.enum([
    'classroom',
    'elearning',
    'hybrid',
    'noClasses', // np. eksternistyczny / bez wykładów
]);

const scheduleSchema = z.enum(['weekday', 'weekend', 'evening', 'flexible']);

/** 2) Co jest w cenie */
const includedSchema = z.object({
    materials: z.boolean().default(false),
    testPlatformAccess: z.boolean().default(false),
    firstAid: z.boolean().default(false),
    internalExamTheory: z.boolean().default(false),
    internalExamPractice: z.boolean().default(false),
});

/** 3) Płatności (raty) */
const installmentsSchema = z
    .object({
        available: z.boolean().default(false),
        zeroPercent: z.boolean().optional(),
        parts: z.number().int().positive().optional(),
        maxMonths: z.number().int().positive().optional(),
    })
    .superRefine((val, ctx) => {
        if (!val.available) {
            // When installments are not available, forbid any extra fields.
            if (
                val.zeroPercent !== undefined ||
                val.parts !== undefined ||
                val.maxMonths !== undefined
            ) {
                ctx.addIssue({
                    code: 'custom',
                    path: [],
                    message:
                        'When "available" is false, do not provide "zeroPercent", "parts", or "maxMonths".',
                });
            }
            return;
        }

        // available = true => need some details
        if (val.parts == null && val.maxMonths == null) {
            ctx.addIssue({
                code: 'custom',
                path: [],
                message:
                    'When "available" is true, provide at least "parts" or "maxMonths".',
            });
        }

        if (val.parts != null && (val.parts < 2 || val.parts > 60)) {
            ctx.addIssue({
                code: 'custom',
                path: ['parts'],
                message: '"parts" must be between 2 and 60.',
            });
        }

        if (
            val.maxMonths != null &&
            (val.maxMonths < 1 || val.maxMonths > 60)
        ) {
            ctx.addIssue({
                code: 'custom',
                path: ['maxMonths'],
                message: '"maxMonths" must be between 1 and 60.',
            });
        }
    });

/** 4) Zniżki / uprawnienia */
const discountSchema = z
    .object({
        kind: z.enum(['student', 'promo', 'code', 'seasonal', 'other']),
        amountPLN: z.number().nonnegative().optional(),
        percent: z.number().min(0).max(100).optional(),
        note: z.string().optional(),
    })
    .superRefine((val, ctx) => {
        const hasAmount = val.amountPLN != null;
        const hasPercent = val.percent != null;

        if (hasAmount === hasPercent) {
            // either both provided OR neither provided
            ctx.addIssue({
                code: 'custom',
                path: [],
                message: 'Provide exactly one of "amountPLN" or "percent".',
            });
            return;
        }

        if (val.amountPLN != null && val.amountPLN <= 0) {
            ctx.addIssue({
                code: 'custom',
                path: ['amountPLN'],
                message: '"amountPLN" must be greater than 0.',
            });
        }

        if (val.percent != null && val.percent <= 0) {
            ctx.addIssue({
                code: 'custom',
                path: ['percent'],
                message: '"percent" must be greater than 0.',
            });
        }
    });

const extraKindSchema = z.enum([
    'practiceHour',
    'theoryAccess',
    'exam',
    'materials',
    'medical',
    'other',
]);

export const courseExtraSchema = z.object({
    uuid: z.uuid(),
    kind: extraKindSchema.default('other'),
    name: z.string(),
    description: z.string().optional(),
    unitPrice: z.number().nonnegative(),
    quantity: z.number().int().positive().default(1),
});

export const courseSchema = z
    .object({
        uuid: z.uuid(),
        category: licenseCategoryCodeSchema,

        name: z.string(),
        description: z.string().optional(),

        variant: courseVariantSchema,
        theoryMode: theoryModeSchema.default('classroom'),
        schedule: scheduleSchema.default('weekday'),
        gearbox: gearboxSchema.default('manual'),
        language: languageSchema,

        theoryHours: z.number().int().nonnegative(),
        practiceHours: z.number().int().positive(),

        basePrice: z.number().nonnegative(),
        installments: installmentsSchema.default({ available: false }),

        included: includedSchema.default({
            materials: false,
            testPlatformAccess: false,
            firstAid: false,
            internalExamTheory: false,
            internalExamPractice: false,
        }),

        discounts: z.array(discountSchema).default([]),
        extras: z.array(courseExtraSchema).default([]),

        targetDurationDays: z.number().int().positive().optional(),
    })
    .superRefine((val, ctx) => {
        if (val.variant === 'express' && val.targetDurationDays == null) {
            ctx.addIssue({
                code: 'custom',
                path: ['targetDurationDays'],
                message:
                    '"targetDurationDays" is required for "express" courses.',
            });
        }

        if (val.variant !== 'express' && val.targetDurationDays != null) {
            ctx.addIssue({
                code: 'custom',
                path: ['targetDurationDays'],
                message:
                    '"targetDurationDays" should be set only for "express" courses.',
            });
        }
    });

export type Course = z.infer<typeof courseSchema>;
export type CourseExtra = z.infer<typeof courseExtraSchema>;
