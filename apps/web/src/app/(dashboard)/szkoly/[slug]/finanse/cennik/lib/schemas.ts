import { z } from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';
import { COURSE_VARIANT_TYPES } from '@/lib/course-variants';
import { schoolSlugSchema } from '@/lib/schemas/transforms';

const booleanFormValueSchema = z.preprocess(
    (value) => value === true || value === 'true' || value === 'on',
    z.boolean(),
);

const nonnegativeIntegerFormValueSchema = z.coerce.number().int().nonnegative();
const courseOfferVariantSchema = z.object({
    uuid: z.uuid(),
    variantType: z.enum(COURSE_VARIANT_TYPES),
    name: z.string(),
    description: z.string().optional().default(''),
    price: z.number().int().nonnegative(),
    theoryHours: z.number().int().nonnegative(),
    practiceHours: z.number().int().nonnegative(),
    sortOrder: z.number().int().nonnegative().optional().default(0),
    isDefault: z.boolean(),
    isActive: z.boolean(),
    acceptsEnrollments: z.boolean(),
});

export const COURSE_OFFER_SCOPE_ITEMS = [
    'INTERNAL_EXAM',
    'LEARNING_MATERIALS',
    'MEDICAL_EXAM',
    'STATE_EXAM_FEE',
    'WORD_ROUTES',
    'CAR_PICKUP',
] as const;

const COURSE_OFFER_PRICE_SOURCES = [
    'SCHOOL_PANEL',
    'PRICE_LIST',
    'PHONE_CONFIRMED',
    'IMPORTED',
] as const;

const courseOfferScopeSchema = z.object({
    uuid: z.uuid(),
    item: z.string(),
    itemLabel: z.string(),
    isIncluded: z.boolean(),
    note: z.string().optional().default(''),
});

export const courseOfferSchema = z.object({
    uuid: z.uuid(),
    name: z.string().optional().default(''),
    category: licenseCategoryCodeSchema,
    categoryName: z.string().optional().default(''),
    basePrice: z.number().int().nonnegative(),
    theoryHours: z.number().int().nonnegative(),
    practiceHours: z.number().int().nonnegative(),
    installmentsAvailable: z.boolean(),
    isActive: z.boolean(),
    acceptsEnrollments: z.boolean(),
    variants: z.array(courseOfferVariantSchema).optional().default([]),
    // The badge is Drively's, so the panel only reads it.
    priceSource: z.string().optional().default(''),
    priceSourceLabel: z.string().optional().default(''),
    nextCourseStart: z.string().nullable().optional().default(null),
    verifiedAt: z.string().nullable().optional().default(null),
    verifiedByName: z.string().optional().default(''),
    isVerified: z.boolean().optional().default(false),
    scopeItems: z.array(courseOfferScopeSchema).optional().default([]),
    // null is "no limit stated"; takenSeats is read from the
    // enrollments, so the panel never shows a figure the checkout disagrees with.
    seatCapacity: z.number().int().nullable().optional().default(null),
    takenSeats: z.number().int().optional().default(0),
    createdAt: z.string(),
    updatedAt: z.string(),
});

export const courseOffersSchema = z.array(courseOfferSchema);

const courseOfferFormVariantSchema = z.object({
    uuid: z.uuid().optional(),
    variantType: z.string().pipe(z.enum(COURSE_VARIANT_TYPES)),
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().max(255).default(''),
    price: nonnegativeIntegerFormValueSchema,
    theoryHours: nonnegativeIntegerFormValueSchema,
    practiceHours: nonnegativeIntegerFormValueSchema,
    sortOrder: nonnegativeIntegerFormValueSchema.default(0),
    isDefault: booleanFormValueSchema.default(false),
    isActive: booleanFormValueSchema.default(true),
    acceptsEnrollments: booleanFormValueSchema.default(true),
});

const courseOfferScopeFormSchema = z.object({
    item: z.string().pipe(z.enum(COURSE_OFFER_SCOPE_ITEMS)),
    // Form-only: whether the school answered this question at all. Silence has
    // to be expressible, because an unanswered item is not a declined one.
    answered: booleanFormValueSchema.default(false),
    isIncluded: booleanFormValueSchema.default(false),
    note: z.string().trim().max(255).default(''),
});

// What the dialog asks when an offer is set up. The rest of an offer has its own
// form on the offer page, and each one sends only its own fields.
export const courseOfferFormSchema = z.object({
    schoolSlug: schoolSlugSchema,
    offerUuid: z.uuid().optional(),
    category: licenseCategoryCodeSchema,
    name: z.string().trim().max(255).default(''),
    basePrice: nonnegativeIntegerFormValueSchema,
    theoryHours: nonnegativeIntegerFormValueSchema,
    practiceHours: nonnegativeIntegerFormValueSchema,
    // Empty means "no limit", which is the state every existing offer is in.
    seatCapacity: z.string().trim().default(''),
});

const offerPageFormFields = {
    schoolSlug: schoolSlugSchema,
    offerUuid: z.uuid(),
};

export const courseOfferFlagsFormSchema = z.object({
    ...offerPageFormFields,
    installmentsAvailable: booleanFormValueSchema,
    isActive: booleanFormValueSchema,
    acceptsEnrollments: booleanFormValueSchema,
});

export const courseOfferVariantsFormSchema = z
    .object({
        ...offerPageFormFields,
        variants: z.array(courseOfferFormVariantSchema).default([]),
    })
    .superRefine((data, ctx) => {
        const defaultVariantsCount = data.variants.filter(
            (variant) => variant.isDefault,
        ).length;
        if (defaultVariantsCount <= 1) return;
        ctx.addIssue({
            code: 'custom',
            path: ['variants'],
            message: 'Tylko jeden wariant kursu może być domyślny.',
        });
    });

export const courseOfferVerificationFormSchema = z.object({
    ...offerPageFormFields,
    priceSource: z
        .string()
        .trim()
        .refine(
            (value) =>
                value === '' ||
                (COURSE_OFFER_PRICE_SOURCES as readonly string[]).includes(
                    value,
                ),
            { message: 'Wybierz źródło ceny z listy.' },
        )
        .default(''),
    nextCourseStart: z.string().trim().default(''),
    scopeItems: z.array(courseOfferScopeFormSchema).default([]),
});

export type CourseOffer = z.infer<typeof courseOfferSchema>;
export type CourseOfferFormVariant = z.output<
    typeof courseOfferFormVariantSchema
>;
export type CourseOfferFormInput = z.input<typeof courseOfferFormSchema>;
export type CourseOfferFormData = z.output<typeof courseOfferFormSchema>;
export type CourseOfferFlagsFormInput = z.input<
    typeof courseOfferFlagsFormSchema
>;
export type CourseOfferFlagsFormData = z.output<
    typeof courseOfferFlagsFormSchema
>;
export type CourseOfferVariantsFormInput = z.input<
    typeof courseOfferVariantsFormSchema
>;
export type CourseOfferVariantsFormData = z.output<
    typeof courseOfferVariantsFormSchema
>;
export type CourseOfferVerificationFormInput = z.input<
    typeof courseOfferVerificationFormSchema
>;
export type CourseOfferVerificationFormData = z.output<
    typeof courseOfferVerificationFormSchema
>;
