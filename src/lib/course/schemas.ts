import z from 'zod';

import { categorySchema } from '../category';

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

const gearboxSchema = z.enum(['manual', 'automatic']);

const languageSchema = z.enum(['pl', 'en', 'uk', 'ru']).default('pl');

/** 2) Co jest w cenie */
const includedSchema = z.object({
    materials: z.boolean().default(false),
    testPlatformAccess: z.boolean().default(false),
    firstAid: z.boolean().default(false),
    internalExamTheory: z.boolean().default(false),
    internalExamPractice: z.boolean().default(false),
});

/** 3) Płatności (raty) */
const installmentsSchema = z.object({
    available: z.boolean().default(false),
    zeroPercent: z.boolean().optional(), // np. raty 0%
    parts: z.number().int().positive().optional(), // np. 3 płatności
    maxMonths: z.number().int().positive().optional(),
});

/** 4) Zniżki / uprawnienia */
const discountSchema = z.object({
    kind: z.enum(['student', 'promo', 'code', 'seasonal', 'other']),
    amountPLN: z.number().nonnegative().optional(),
    percent: z.number().min(0).max(100).optional(),
    note: z.string().optional(), // np. "wymagana legitymacja"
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

export const courseSchema = z.object({
    uuid: z.uuid(),
    category: categorySchema,

    // UX/marketing
    name: z.string(), // np. "Kurs VIP 14 dni"
    description: z.string().optional(),

    // Normalized facets
    variant: courseVariantSchema,
    theoryMode: theoryModeSchema.default('classroom'),
    schedule: scheduleSchema.default('weekday'),
    gearbox: gearboxSchema.default('manual'),
    language: languageSchema,

    // Curriculum (to już masz, tylko zgrupowane)
    theoryHours: z.number().int().nonnegative(),
    practiceHours: z.number().int().positive(),

    // Pricing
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

    // Przydatne przy "express/vip"
    targetDurationDays: z.number().int().positive().optional(), // np. 14/16 dni
});

export type Course = z.infer<typeof courseSchema>;
export type CourseExtra = z.infer<typeof courseExtraSchema>;
