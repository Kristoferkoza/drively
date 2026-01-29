import { z } from 'zod';

import { licenseCategoryCodeSchema } from '../category';
import { courseSchema } from '../course/schemas';
import { instructorSchema } from '../instructor/schemas';
import { reviewSchema } from '../review/schemas';
import { languageSchema } from '../schemas/language';
import { weeklyAvailabilitySchema } from '../time';
import { vehicleSchema } from '../vehicle/schemas';

// --- small building blocks ---

const geoPointSchema = z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
});

const contactSchema = z.object({
    phone: z.string().trim().optional(),
    email: z.email().optional(),
});

const linksSchema = z.object({
    websiteUrl: z.url().optional(),
    facebookUrl: z.url().optional(),
    instagramUrl: z.url().optional(),
    tiktokUrl: z.url().optional(),
    googleMapsUrl: z.url().optional(),
});

const mediaSchema = z.object({
    logoUrl: z.url().optional(),
    coverUrl: z.url().optional(),
    galleryUrls: z.array(z.url()).default([]),
});

const addressSchema = z.object({
    line1: z.string(), // street + number or human readable line
    line2: z.string().optional(), // e.g. "lok. 312"
    postalCode: z.string().optional(),
    city: z.string(),
    countryCode: z.string().length(2).default('PL'),
});

const ratingSummarySchema = z.object({
    ratingAvg: z.number().min(0).max(5).optional(), // omit when no reviews
    reviewCount: z.number().int().min(0).default(0),
});

const passRateSchema = z.object({
    // Keep it flexible: sources differ (self-reported vs external).
    source: z.enum(['selfReported', 'external', 'unknown']).default('unknown'),
    percent: z.number().min(0).max(100).optional(),
    note: z.string().optional(), // e.g. "WORD X, year 2025"
});

const schoolServicesSchema = z.object({
    offersElearning: z.boolean().default(false),
    offersExtraDriving: z.boolean().default(false),
    offersExpressCourses: z.boolean().default(false),
    offersVouchers: z.boolean().default(false),
    offersMedicalExams: z.boolean().default(false), // "badania lekarskie"
});

const facilitiesSchema = z.object({
    hasOwnTrainingYard: z.boolean().default(false),
    vehiclesExamLike: z.boolean().default(false), // "identyczne jak na egzaminie"
    note: z.string().optional(), // free-text for UX/marketing
});

export const drivingSchoolLocationSchema = z.object({
    uuid: z.uuid(),

    label: z.string().optional(), // e.g. "Biuro Ursynów", "Plac manewrowy"
    address: addressSchema,
    geo: geoPointSchema.optional(),

    contact: contactSchema.optional(),

    // Office opening hours / contact hours
    openingHours: weeklyAvailabilitySchema.optional(),

    // Where lessons start (very common on OSK sites: near WORD / city center / etc.)
    meetingPointNote: z.string().optional(),

    // Optional: if this location is a training yard / special place
    isTrainingYard: z.boolean().default(false),
});

export type DrivingSchoolLocation = z.infer<typeof drivingSchoolLocationSchema>;

// --- summary vs details ---

export const drivingSchoolSummarySchema = z.object({
    uuid: z.uuid(),
    name: z.string(),

    // One primary location is enough for list views.
    primaryCity: z.string(),
    primaryAddressLine: z.string(),

    categories: z.array(licenseCategoryCodeSchema).default([]),

    stats: ratingSummarySchema.default({ reviewCount: 0 }),
    passRate: passRateSchema.optional(),

    media: mediaSchema.optional(),
});

export const drivingSchoolDetailsSchema = drivingSchoolSummarySchema.extend({
    description: z.string().optional(),

    // Full contact + links
    contact: contactSchema.optional(),
    links: linksSchema.optional(),

    // Multiple offices / branches are common
    locations: z.array(drivingSchoolLocationSchema).default([]),

    // Languages can matter (e.g. English-speaking instructors)
    languages: z.array(languageSchema).default(['pl']),

    // What the school generally offers (cross-cutting)
    services: schoolServicesSchema.default({
        offersElearning: false,
        offersExtraDriving: false,
        offersExpressCourses: false,
        offersVouchers: false,
        offersMedicalExams: false,
    }),

    facilities: facilitiesSchema.default({
        hasOwnTrainingYard: false,
        vehiclesExamLike: false,
    }),

    // Policies / regulations / refunds
    policies: z
        .object({
            refundPolicy: z.string().optional(),
            cancellationPolicy: z.string().optional(), // e.g. "24h notice"
            rulesUrl: z.url().optional(), // link to "Regulamin" page if available
        })
        .optional(),

    // Domain aggregates / related entities
    courses: z.array(courseSchema).default([]),
    instructors: z.array(instructorSchema).default([]),
    vehicles: z.array(vehicleSchema).default([]),
    reviews: z.array(reviewSchema).default([]),
});

export const drivingSchoolsSchema = z.object({
    items: z.array(drivingSchoolSummarySchema),
    totalCount: z.number().int(),
});

export type DrivingSchoolSummary = z.infer<typeof drivingSchoolSummarySchema>;
export type DrivingSchoolDetails = z.infer<typeof drivingSchoolDetailsSchema>;
export type DrivingSchools = z.infer<typeof drivingSchoolsSchema>;
