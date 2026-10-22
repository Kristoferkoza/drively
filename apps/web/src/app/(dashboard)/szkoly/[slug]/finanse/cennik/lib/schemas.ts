import { z } from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';
import { courseOfferVerificationSchema } from '@/lib/course-offer-verification';
import {
    COURSE_VARIANT_TYPES,
    courseVariantIdentitySchema,
} from '@/lib/course-variants';
import {
    booleanFormValueSchema,
    nonnegativeIntegerFormValueSchema,
    schoolSlugSchema,
} from '@/lib/schemas/transforms';
import { wholeZlotyFormValueSchema } from '@/lib/whole-zloty';

const courseOfferVariantSchema = courseVariantIdentitySchema.extend({
    price: z.number().int().nonnegative(),
    theoryHours: z.number().int().nonnegative(),
    practiceHours: z.number().int().nonnegative(),
    sortOrder: z.number().int().nonnegative().optional().default(0),
    isDefault: z.boolean(),
    isActive: z.boolean(),
    acceptsEnrollments: z.boolean(),
    updatedAt: z.string(),
});

export const COURSE_OFFER_SCOPE_ITEMS = [
    'INTERNAL_EXAM',
    'LEARNING_MATERIALS',
    'MEDICAL_EXAM',
    'STATE_EXAM_FEE',
    'WORD_ROUTES',
    'CAR_PICKUP',
] as const;

export const COURSE_OFFER_SCOPE_LABELS: Record<
    (typeof COURSE_OFFER_SCOPE_ITEMS)[number],
    string
> = {
    INTERNAL_EXAM: 'Egzamin wewnętrzny',
    LEARNING_MATERIALS: 'Materiały do nauki',
    MEDICAL_EXAM: 'Badanie lekarskie',
    STATE_EXAM_FEE: 'Opłata za egzamin państwowy',
    WORD_ROUTES: 'Jazdy po trasach egzaminacyjnych',
    CAR_PICKUP: 'Podstawianie auta pod wskazany adres',
};

export const COURSE_OFFER_PRICE_SOURCES = [
    'SCHOOL_PANEL',
    'PRICE_LIST',
    'PHONE_CONFIRMED',
    'IMPORTED',
] as const;

export const COURSE_OFFER_PRICE_SOURCE_LABELS: Record<
    (typeof COURSE_OFFER_PRICE_SOURCES)[number],
    string
> = {
    SCHOOL_PANEL: 'Podane w panelu',
    PRICE_LIST: 'Z cennika szkoły',
    PHONE_CONFIRMED: 'Potwierdzone telefonicznie',
    IMPORTED: 'Z importu danych',
};

const courseOfferScopeSchema = z.object({
    uuid: z.uuid(),
    item: z.string(),
    itemLabel: z.string(),
    isIncluded: z.boolean(),
    note: z.string().optional().default(''),
});

export const courseOfferSchema = courseOfferVerificationSchema.extend({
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
    verifiedByName: z.string().optional().default(''),
    scopeItems: z.array(courseOfferScopeSchema).optional().default([]),
    // null is "no limit stated"; takenSeats is read from the
    // enrollments, so the panel never shows a figure the checkout disagrees with.
    seatCapacity: z.number().int().nullable().optional().default(null),
    takenSeats: z.number().int().optional().default(0),
    createdAt: z.string(),
    updatedAt: z.string(),
});

export const courseOffersSchema = z.array(courseOfferSchema);

// An empty price reads as 0 and is refused, so a missing price never saves as free.
const positivePriceFormValueSchema = wholeZlotyFormValueSchema.refine(
    (price) => price > 0,
    'Podaj cenę większą od 0 zł.',
);

const courseOfferFormVariantSchema = z.object({
    uuid: z.uuid().optional(),
    variantType: z.string().pipe(z.enum(COURSE_VARIANT_TYPES)),
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().max(255).default(''),
    price: positivePriceFormValueSchema,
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
    // Required like a variant's: a blank name on an edit would rename a live course.
    name: z.string().trim().min(1, 'Podaj nazwę oferty.').max(255),
    basePrice: positivePriceFormValueSchema,
    theoryHours: nonnegativeIntegerFormValueSchema,
    practiceHours: nonnegativeIntegerFormValueSchema,
    // Empty means "no limit", which is the state every existing offer is in.
    seatCapacity: z.string().trim().default(''),
    expectedUpdatedAt: z.string().optional(),
});

export const courseOfferUpdateFormSchema = courseOfferFormSchema.extend({
    offerUuid: z.uuid(),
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

// One variant, saved on its own; the backend keeps the offer-wide rules against the rest.
export const courseOfferVariantFormSchema = courseOfferFormVariantSchema.extend(
    {
        ...offerPageFormFields,
        expectedUpdatedAt: z.string().optional(),
    },
);

export const courseOfferVerificationFormSchema = z.object({
    ...offerPageFormFields,
    priceSource: z
        .string()
        .trim()
        .pipe(
            z.union([z.enum(COURSE_OFFER_PRICE_SOURCES), z.literal('')], {
                message: 'Wybierz źródło ceny z listy.',
            }),
        )
        .default(''),
    nextCourseStart: z.string().trim().default(''),
    scopeItems: z.array(courseOfferScopeFormSchema).default([]),
    expectedUpdatedAt: z.string().optional(),
});

export type CourseOffer = z.infer<typeof courseOfferSchema>;
export type CourseOfferFormInput = z.input<typeof courseOfferFormSchema>;
export type CourseOfferFormData = z.output<typeof courseOfferFormSchema>;
export type CourseOfferFlagsFormInput = z.input<
    typeof courseOfferFlagsFormSchema
>;
export type CourseOfferFlagsFormData = z.output<
    typeof courseOfferFlagsFormSchema
>;
export type CourseOfferVariantFormInput = z.input<
    typeof courseOfferVariantFormSchema
>;
export type CourseOfferVariantFormData = z.output<
    typeof courseOfferVariantFormSchema
>;
export type CourseOfferVerificationFormInput = z.input<
    typeof courseOfferVerificationFormSchema
>;
export type CourseOfferVerificationFormData = z.output<
    typeof courseOfferVerificationFormSchema
>;
