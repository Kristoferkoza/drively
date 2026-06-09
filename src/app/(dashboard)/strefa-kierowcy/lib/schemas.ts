import { z } from 'zod';

import { dateSchema, dateTimeSchema } from '@/lib/schemas/transforms';

export const driverZonePostKindSchema = z.enum([
    'EDUCATIONAL_MATERIAL',
    'LEGAL_UPDATE',
    'JOB_OFFER',
]);

export const driverZoneJobOfferTypeSchema = z.enum([
    'DRIVER_CATEGORY_B',
    'DELIVERY_DRIVER',
    'COURIER',
    'VAN_DRIVER',
    'DRIVER_CATEGORY_C',
    'DRIVER_CATEGORY_CE',
    'BUS_DRIVER',
    'INTERNATIONAL_TRANSPORT',
    'LOCAL_TRANSPORT',
    'SEASONAL_WORK',
    'INTERNSHIP',
]);

export const driverZoneJobWorkModeSchema = z.enum([
    'LOCAL',
    'NATIONAL',
    'INTERNATIONAL',
    'MIXED',
]);

export const driverZoneJobExperienceLevelSchema = z.enum([
    'NO_EXPERIENCE',
    'EXPERIENCE_WELCOME',
    'EXPERIENCE_REQUIRED',
    'PROFESSIONAL_EXPERIENCE',
]);

export const driverZoneEmployerVerificationStatusSchema = z.enum([
    'UNVERIFIED',
    'VERIFIED_COMPANY',
    'DRIVELY_PARTNER',
]);

export const driverZoneJobContractTypeSchema = z.enum([
    'EMPLOYMENT_CONTRACT',
    'B2B',
    'MANDATE_CONTRACT',
    'TEMPORARY_CONTRACT',
]);

export const driverZoneJobSalaryRangeSchema = z.enum([
    'UP_TO_6000',
    'FROM_6000_TO_9000',
    'FROM_9000_TO_12000',
    'FROM_12000',
]);

export const driverZoneMaterialTypeSchema = z.enum([
    'VIDEO',
    'PDF',
    'ARTICLE',
    'ONLINE_COURSE',
    'CHECKLIST',
    'EBOOK',
    'EXAM_ROUTE',
    'EXERCISES',
]);

export const driverZoneLearningCategorySchema = z.enum([
    'THEORY',
    'MANEUVERING_AREA',
    'PARKING',
    'INTERSECTIONS',
    'ROUNDABOUTS',
    'CITY_DRIVING',
    'FIRST_AID',
    'ROAD_SIGNS',
    'EXAM_STRESS',
    'PRACTICAL_EXAM',
    'THEORY_EXAM',
]);

export const driverZoneCourseStageSchema = z.enum([
    'BEFORE_COURSE',
    'THEORY_IN_PROGRESS',
    'FIRST_DRIVES',
    'BEFORE_INTERNAL_EXAM',
    'BEFORE_STATE_EXAM',
    'AFTER_FAILED_EXAM',
    'AFTER_PASSED_EXAM',
]);

export const driverZoneMaterialPriceTypeSchema = z.enum([
    'FREE',
    'PAID',
    'FREEMIUM',
]);

export const driverZoneMaterialDifficultyLevelSchema = z.enum([
    'BASIC',
    'INTERMEDIATE',
    'ADVANCED',
]);

export const driverZoneMaterialDurationRangeSchema = z.enum([
    'UP_TO_15',
    'FROM_15_TO_30',
    'FROM_30_TO_60',
    'FROM_60',
]);

export const driverZoneCommercialLabelSchema = z.enum([
    'PARTNER_MATERIAL',
    'EXTERNAL_OFFER',
    'PROMOTED',
]);

export const driverZoneAuthorVerificationStatusSchema = z.enum([
    'VERIFIED_INSTRUCTOR',
    'VERIFIED_SCHOOL',
    'DRIVELY_PARTNER',
]);

export const driverZoneLegalUpdateScopeSchema = z.enum(['NATIONAL', 'LOCAL']);

export const driverZoneLegalImpactLevelSchema = z.enum([
    'INFORMATIONAL',
    'IMPORTANT_FOR_LEARNERS',
    'IMPORTANT_FOR_SCHOOLS',
    'IMPORTANT_FOR_INSTRUCTORS',
    'IMPORTANT_FOR_PROFESSIONAL_DRIVERS',
]);

export const driverZoneContentFreshnessStatusSchema = z.enum([
    'CURRENT',
    'NEEDS_REVIEW',
    'OUTDATED',
    'ARCHIVAL',
]);

export const driverZonePostSortSchema = z.enum([
    'NEWEST',
    'FEATURED',
    'HIGHEST_RATED',
    'POPULAR',
]);

export const driverZoneModerationActionSchema = z.enum(['RESTORE', 'ARCHIVE']);

export const driverZoneSubmissionModerationActionSchema = z.enum([
    'PUBLISH',
    'REQUEST_CHANGES',
    'REJECT',
]);

export const driverZoneSubmissionRejectionReasonSchema = z.enum([
    'SPAM',
    'LOW_QUALITY',
    'WRONG_CATEGORY',
    'UNCLEAR_OFFER',
    'RULES_VIOLATION',
    'MISSING_AUTHOR_DATA',
    'OTHER',
]);

export const driverZoneContentReportStatusSchema = z.enum(['OPEN', 'RESOLVED']);

export const driverZoneContentReportReasonSchema = z.enum([
    'SPAM',
    'SCAM',
    'OUTDATED',
    'FACTUAL_ERROR',
    'RULES_VIOLATION',
    'OTHER',
]);

export const driverZoneFilterOptionSchema = z.object({
    value: z.string(),
    label: z.string(),
});

export const driverZonePostSchema = z.object({
    uuid: z.uuid(),
    kind: driverZonePostKindSchema,
    kindLabel: z.string(),
    title: z.string(),
    excerpt: z.string(),
    content: z.string(),
    authorName: z.string(),
    organizationName: z.string(),
    contentFreshnessStatus: z.string(),
    contentFreshnessStatusLabel: z.string(),
    contentFreshnessNote: z.string(),
    contentLastReviewedAt: dateTimeSchema.nullable(),
    employerVerificationStatus: z.string(),
    employerVerificationStatusLabel: z.string(),
    employerDescription: z.string(),
    employerWebsiteUrl: z.string(),
    sourceLabel: z.string(),
    sourceUrl: z.string(),
    externalUrl: z.string(),
    legalScope: z.string(),
    legalScopeLabel: z.string(),
    legalImpactLevel: z.string(),
    legalImpactLevelLabel: z.string(),
    effectiveFrom: dateSchema.nullable(),
    summaryForLearners: z.string(),
    summaryForSchools: z.string(),
    summaryForInstructors: z.string(),
    summaryForProfessionalDrivers: z.string(),
    lastVerifiedAt: dateTimeSchema.nullable(),
    checkedByName: z.string(),
    checkedByRole: z.string(),
    isLegalAlert: z.boolean(),
    legalAlertTitle: z.string(),
    legalAlertSummary: z.string(),
    legalAlertExpiresAt: dateTimeSchema.nullable(),
    contactEmail: z.string(),
    contactPhone: z.string(),
    city: z.string(),
    licenseCategory: z.string(),
    materialType: z.string(),
    materialTypeLabel: z.string(),
    learningCategory: z.string(),
    learningCategoryLabel: z.string(),
    courseStage: z.string(),
    courseStageLabel: z.string(),
    priceType: z.string(),
    priceTypeLabel: z.string(),
    materialDifficultyLevel: z.string(),
    materialDifficultyLevelLabel: z.string(),
    estimatedLearningMinutes: z.number().int().positive().nullable(),
    materialDurationRangeLabel: z.string(),
    learningGoal: z.string(),
    practiceTasks: z.string(),
    recommendedAfterProblem: z.string(),
    priceAmount: z.number().nonnegative().nullable(),
    priceCurrency: z.string(),
    purchaseUrl: z.string(),
    isDrivelyIntermediated: z.boolean(),
    requiresPayment: z.boolean().default(false),
    hasAccess: z.boolean().default(true),
    paymentSourceType: z.string().default(''),
    commercialLabel: z.string(),
    commercialLabelLabel: z.string(),
    authorRole: z.string(),
    authorCity: z.string(),
    authorSchoolName: z.string(),
    authorUrl: z.string(),
    authorBio: z.string(),
    authorVerificationStatus: z.string(),
    authorVerificationStatusLabel: z.string(),
    authorPublishedMaterialsCount: z.number().int().min(0),
    jobOfferType: z.string(),
    jobOfferTypeLabel: z.string(),
    jobContractType: z.string(),
    jobContractTypeLabel: z.string(),
    jobRequirements: z.string(),
    jobResponsibilities: z.string(),
    jobWorkMode: z.string(),
    jobWorkModeLabel: z.string(),
    jobWorkSystem: z.string(),
    jobSalary: z.string(),
    jobSalaryMin: z.number().int().nonnegative().nullable(),
    jobSalaryMax: z.number().int().nonnegative().nullable(),
    jobBenefits: z.string(),
    jobApplicationDeadline: dateSchema.nullable(),
    isRemoteRecruitment: z.boolean(),
    jobExperienceLevel: z.string(),
    jobExperienceLevelLabel: z.string(),
    isSaved: z.boolean(),
    isCompleted: z.boolean(),
    ratingAverage: z.number().min(0).max(5),
    ratingCount: z.number().int().min(0),
    viewCount: z.number().int().min(0),
    ctaClickCount: z.number().int().min(0),
    myRating: z.number().int().min(1).max(5).nullable(),
    isFeatured: z.boolean(),
    isReportedByMe: z.boolean(),
    tags: z.array(driverZoneFilterOptionSchema),
    publishedAt: dateTimeSchema.nullable(),
    updatedAt: dateTimeSchema,
    expiresAt: dateTimeSchema.nullable(),
});

const DRIVER_ZONE_MAX_INLINE_LINKS = 3;
const DRIVER_ZONE_INLINE_URL_PATTERN = /https?:\/\/[^\s<>()]+/gi;
const DRIVER_ZONE_BLOCKED_LINK_DOMAINS = [
    'bit.ly',
    'cutt.ly',
    'goo.gl',
    'is.gd',
    'ow.ly',
    'rebrand.ly',
    'shorturl.at',
    't.co',
    'tinyurl.com',
];
const DRIVER_ZONE_BLOCKED_SUBMISSION_PHRASES = [
    '100% zdasz',
    'bez egzaminu',
    'bez kursu i egzaminu',
    'gwarancja zdania',
    'kup prawo jazdy',
    'lewe dokumenty',
    'prawo jazdy bez egzaminu',
    'pewny egzamin',
    'załatwię prawo jazdy',
    'załatwimy prawo jazdy',
];

const getDriverZoneInlineUrlCount = (values: string[]): number =>
    values.reduce(
        (count, value) =>
            count + (value.match(DRIVER_ZONE_INLINE_URL_PATTERN) ?? []).length,
        0,
    );

const getDriverZoneUrlDomain = (value: string): string => {
    try {
        return new URL(value).hostname.toLowerCase().replace(/^www\./, '');
    } catch {
        return '';
    }
};

const usesBlockedDriverZoneDomain = (value: string): boolean => {
    const domain = getDriverZoneUrlDomain(value);
    if (!domain) return false;

    return DRIVER_ZONE_BLOCKED_LINK_DOMAINS.some(
        (blockedDomain) =>
            domain === blockedDomain || domain.endsWith(`.${blockedDomain}`),
    );
};

const hasBlockedDriverZonePhrase = (value: string): boolean => {
    const normalizedValue = value
        .toLocaleLowerCase('pl-PL')
        .split(/\s+/)
        .join(' ');

    return DRIVER_ZONE_BLOCKED_SUBMISSION_PHRASES.some((phrase) =>
        normalizedValue.includes(phrase),
    );
};

const optionalUrlSchema = z
    .string()
    .trim()
    .refine((value) => value === '' || z.url().safeParse(value).success, {
        message: 'Podaj poprawny adres URL.',
    });

const optionalEmailSchema = z
    .string()
    .trim()
    .refine((value) => value === '' || z.email().safeParse(value).success, {
        message: 'Podaj poprawny adres e-mail.',
    });

const optionalDateStringSchema = z
    .string()
    .trim()
    .refine((value) => value === '' || z.iso.date().safeParse(value).success, {
        message: 'Podaj poprawną datę.',
    });

const optionalBooleanSchema = z.preprocess(
    (value) => value === true || value === 'true',
    z.boolean(),
);

const optionalPriceAmountSchema = z.preprocess(
    (value) => (value === '' || value == null ? null : value),
    z.coerce.number().nonnegative('Cena nie może być ujemna.').nullable(),
);

const optionalSalaryAmountSchema = z.preprocess(
    (value) => (value === '' || value == null ? null : value),
    z.coerce
        .number()
        .int('Podaj pełną kwotę bez groszy.')
        .nonnegative('Kwota nie może być ujemna.')
        .nullable(),
);

export const educationalMaterialSubmissionFormSchema = z
    .object({
        title: z
            .string()
            .trim()
            .min(5, 'Tytuł musi mieć co najmniej 5 znaków.')
            .max(180, 'Tytuł może mieć maksymalnie 180 znaków.'),
        excerpt: z
            .string()
            .trim()
            .min(20, 'Krótki opis musi mieć co najmniej 20 znaków.')
            .max(280, 'Krótki opis może mieć maksymalnie 280 znaków.'),
        content: z
            .string()
            .trim()
            .min(80, 'Opis materiału musi mieć co najmniej 80 znaków.'),
        authorName: z.string().trim().max(150).default(''),
        organizationName: z.string().trim().max(150).default(''),
        externalUrl: optionalUrlSchema.default(''),
        city: z.string().trim().max(120).default(''),
        licenseCategory: z.string().trim().max(10).default(''),
        materialType: z
            .union([driverZoneMaterialTypeSchema, z.literal('')])
            .refine(Boolean, { message: 'Wybierz typ materiału.' }),
        learningCategory: z
            .union([driverZoneLearningCategorySchema, z.literal('')])
            .refine(Boolean, { message: 'Wybierz kategorię nauki.' }),
        courseStage: z
            .union([driverZoneCourseStageSchema, z.literal('')])
            .refine(Boolean, { message: 'Wybierz etap kursu.' }),
        priceType: z
            .union([driverZoneMaterialPriceTypeSchema, z.literal('')])
            .refine(Boolean, { message: 'Wybierz dostępność cenową.' }),
        materialDifficultyLevel: z
            .union([driverZoneMaterialDifficultyLevelSchema, z.literal('')])
            .refine(Boolean, { message: 'Wybierz poziom materiału.' }),
        estimatedLearningMinutes: z.coerce
            .number()
            .int('Podaj pełną liczbę minut.')
            .min(5, 'Czas przerobienia musi mieć co najmniej 5 minut.')
            .max(600, 'Czas przerobienia może mieć maksymalnie 600 minut.'),
        learningGoal: z
            .string()
            .trim()
            .min(20, 'Cel materiału musi mieć co najmniej 20 znaków.')
            .max(300, 'Cel materiału może mieć maksymalnie 300 znaków.'),
        practiceTasks: z.string().trim().default(''),
        recommendedAfterProblem: z.string().trim().max(250).default(''),
        priceAmount: optionalPriceAmountSchema,
        priceCurrency: z
            .string()
            .trim()
            .max(3, 'Waluta może mieć maksymalnie 3 znaki.')
            .default('PLN'),
        purchaseUrl: optionalUrlSchema.default(''),
        isDrivelyIntermediated: optionalBooleanSchema.default(false),
        commercialLabel: z
            .union([driverZoneCommercialLabelSchema, z.literal('')])
            .default(''),
        authorRole: z.string().trim().max(120).default(''),
        authorCity: z.string().trim().max(120).default(''),
        authorSchoolName: z.string().trim().max(150).default(''),
        authorUrl: optionalUrlSchema.default(''),
        authorBio: z.string().trim().max(500).default(''),
        tags: z.array(z.string()).default([]),
    })
    .refine(
        (value) => value.priceType === 'FREE' || value.priceAmount !== null,
        {
            message: 'Podaj cenę materiału płatnego albo freemium.',
            path: ['priceAmount'],
        },
    )
    .superRefine((value, ctx) => {
        const textValues = [
            value.title,
            value.excerpt,
            value.content,
            value.learningGoal,
            value.practiceTasks,
            value.recommendedAfterProblem,
            value.authorBio,
        ];

        if (
            getDriverZoneInlineUrlCount(textValues) >
            DRIVER_ZONE_MAX_INLINE_LINKS
        ) {
            ctx.addIssue({
                code: 'custom',
                path: ['content'],
                message:
                    'Zgłoszenie może zawierać maksymalnie 3 linki w opisach. Najważniejsze adresy podaj w dedykowanych polach formularza.',
            });
        }

        (
            [
                ['externalUrl', value.externalUrl],
                ['purchaseUrl', value.purchaseUrl],
                ['authorUrl', value.authorUrl],
            ] as const
        ).forEach(([path, url]) => {
            if (url && usesBlockedDriverZoneDomain(url)) {
                ctx.addIssue({
                    code: 'custom',
                    path: [path],
                    message:
                        'Nie używaj skracaczy URL. Podaj pełny, docelowy adres strony.',
                });
            }
        });

        (
            [
                ['title', value.title],
                ['excerpt', value.excerpt],
                ['content', value.content],
                ['learningGoal', value.learningGoal],
                ['practiceTasks', value.practiceTasks],
                ['recommendedAfterProblem', value.recommendedAfterProblem],
                ['authorBio', value.authorBio],
            ] as const
        ).forEach(([path, fieldValue]) => {
            if (fieldValue && hasBlockedDriverZonePhrase(fieldValue)) {
                ctx.addIssue({
                    code: 'custom',
                    path: [path],
                    message:
                        'To pole zawiera obietnicę albo sformułowanie, którego nie można publikować w Strefie kierowcy.',
                });
            }
        });
    });

export const jobOfferSubmissionFormSchema = z
    .object({
        title: z
            .string()
            .trim()
            .min(5, 'Tytuł musi mieć co najmniej 5 znaków.')
            .max(180, 'Tytuł może mieć maksymalnie 180 znaków.'),
        excerpt: z
            .string()
            .trim()
            .min(20, 'Krótki opis musi mieć co najmniej 20 znaków.')
            .max(280, 'Krótki opis może mieć maksymalnie 280 znaków.'),
        content: z
            .string()
            .trim()
            .min(80, 'Opis oferty musi mieć co najmniej 80 znaków.'),
        organizationName: z
            .string()
            .trim()
            .min(2, 'Podaj nazwę firmy publikującej ofertę.')
            .max(150, 'Nazwa firmy może mieć maksymalnie 150 znaków.'),
        employerDescription: z
            .string()
            .trim()
            .max(500, 'Opis pracodawcy może mieć maksymalnie 500 znaków.')
            .default(''),
        employerWebsiteUrl: optionalUrlSchema.default(''),
        externalUrl: optionalUrlSchema.default(''),
        contactEmail: optionalEmailSchema.default(''),
        contactPhone: z.string().trim().max(40).default(''),
        city: z
            .string()
            .trim()
            .min(2, 'Podaj lokalizację oferty.')
            .max(120, 'Miasto może mieć maksymalnie 120 znaków.'),
        licenseCategory: z
            .string()
            .trim()
            .min(1, 'Podaj wymaganą kategorię prawa jazdy.')
            .max(10, 'Kategoria prawa jazdy może mieć maksymalnie 10 znaków.'),
        jobOfferType: z
            .union([driverZoneJobOfferTypeSchema, z.literal('')])
            .refine(Boolean, { message: 'Wybierz typ pracy.' }),
        jobContractType: z
            .union([driverZoneJobContractTypeSchema, z.literal('')])
            .refine(Boolean, { message: 'Wybierz typ umowy.' }),
        jobRequirements: z
            .string()
            .trim()
            .min(20, 'Wymagania muszą mieć co najmniej 20 znaków.'),
        jobResponsibilities: z
            .string()
            .trim()
            .min(20, 'Obowiązki muszą mieć co najmniej 20 znaków.'),
        jobWorkMode: z
            .union([driverZoneJobWorkModeSchema, z.literal('')])
            .refine(Boolean, { message: 'Wybierz tryb pracy.' }),
        jobWorkSystem: z
            .string()
            .trim()
            .min(2, 'Podaj system albo harmonogram pracy.')
            .max(120, 'System pracy może mieć maksymalnie 120 znaków.'),
        jobSalary: z
            .string()
            .trim()
            .min(2, 'Podaj wynagrodzenie albo wpisz, że nie podano.')
            .max(120, 'Wynagrodzenie może mieć maksymalnie 120 znaków.'),
        jobSalaryMin: optionalSalaryAmountSchema,
        jobSalaryMax: optionalSalaryAmountSchema,
        jobBenefits: z.string().trim().default(''),
        jobApplicationDeadline: optionalDateStringSchema.default(''),
        isRemoteRecruitment: optionalBooleanSchema.default(false),
        jobExperienceLevel: z
            .union([driverZoneJobExperienceLevelSchema, z.literal('')])
            .refine(Boolean, { message: 'Wybierz wymagane doświadczenie.' }),
        tags: z.array(z.string()).default([]),
    })
    .refine(
        (value) =>
            Boolean(
                value.externalUrl || value.contactEmail || value.contactPhone,
            ),
        {
            message: 'Podaj przynajmniej jedną metodę kontaktu.',
            path: ['externalUrl'],
        },
    )
    .refine(
        (value) =>
            (value.jobSalaryMin === null) === (value.jobSalaryMax === null),
        {
            message: 'Podaj obie granice wynagrodzenia albo zostaw obie puste.',
            path: ['jobSalaryMax'],
        },
    )
    .refine(
        (value) =>
            value.jobSalaryMin === null ||
            value.jobSalaryMax === null ||
            value.jobSalaryMin <= value.jobSalaryMax,
        {
            message:
                'Górna granica wynagrodzenia nie może być niższa od dolnej.',
            path: ['jobSalaryMax'],
        },
    )
    .superRefine((value, ctx) => {
        const textValues = [
            value.title,
            value.excerpt,
            value.content,
            value.employerDescription,
            value.jobRequirements,
            value.jobResponsibilities,
            value.jobBenefits,
        ];

        if (
            getDriverZoneInlineUrlCount(textValues) >
            DRIVER_ZONE_MAX_INLINE_LINKS
        ) {
            ctx.addIssue({
                code: 'custom',
                path: ['content'],
                message:
                    'Zgłoszenie może zawierać maksymalnie 3 linki w opisach. Najważniejsze adresy podaj w dedykowanych polach formularza.',
            });
        }

        (
            [
                ['employerWebsiteUrl', value.employerWebsiteUrl],
                ['externalUrl', value.externalUrl],
            ] as const
        ).forEach(([path, url]) => {
            if (url && usesBlockedDriverZoneDomain(url)) {
                ctx.addIssue({
                    code: 'custom',
                    path: [path],
                    message:
                        'Nie używaj skracaczy URL. Podaj pełny, docelowy adres strony.',
                });
            }
        });

        (
            [
                ['title', value.title],
                ['excerpt', value.excerpt],
                ['content', value.content],
                ['employerDescription', value.employerDescription],
                ['jobRequirements', value.jobRequirements],
                ['jobResponsibilities', value.jobResponsibilities],
                ['jobBenefits', value.jobBenefits],
            ] as const
        ).forEach(([path, fieldValue]) => {
            if (fieldValue && hasBlockedDriverZonePhrase(fieldValue)) {
                ctx.addIssue({
                    code: 'custom',
                    path: [path],
                    message:
                        'To pole zawiera obietnicę albo sformułowanie, którego nie można publikować w Strefie kierowcy.',
                });
            }
        });
    });

export const materialRatingFormSchema = z.object({
    value: z.coerce.number().int().min(1).max(5),
});

export const submissionModerationFormSchema = z.object({
    rejectionReason: z
        .union([driverZoneSubmissionRejectionReasonSchema, z.literal('')])
        .default(''),
    note: z
        .string()
        .trim()
        .max(500, 'Notatka może mieć maksymalnie 500 znaków.')
        .default(''),
});

export const contentReportFormSchema = z.object({
    reason: z
        .union([driverZoneContentReportReasonSchema, z.literal('')])
        .refine(Boolean, { message: 'Wybierz powód zgłoszenia.' }),
    note: z
        .string()
        .trim()
        .max(500, 'Opis zgłoszenia może mieć maksymalnie 500 znaków.')
        .default(''),
});

export const contentReportResponseSchema = z.object({
    isReportedByMe: z.boolean(),
    reportCount: z.number().int().min(0),
    wasAutoHidden: z.boolean(),
});

export const driverZoneModerationSubmissionSchema = z.object({
    uuid: z.uuid(),
    kind: driverZonePostKindSchema,
    kindLabel: z.string(),
    status: z.enum([
        'PENDING',
        'CHANGES_REQUESTED',
        'PUBLISHED',
        'REJECTED',
        'ARCHIVED',
    ]),
    statusLabel: z.string(),
    title: z.string(),
    excerpt: z.string(),
    content: z.string(),
    authorName: z.string(),
    authorEmail: z.string(),
    organizationName: z.string(),
    contentFreshnessStatus: z.string(),
    contentFreshnessStatusLabel: z.string(),
    contentFreshnessNote: z.string(),
    contentLastReviewedAt: dateTimeSchema.nullable(),
    employerVerificationStatus: z.string(),
    employerVerificationStatusLabel: z.string(),
    employerDescription: z.string(),
    employerWebsiteUrl: z.string(),
    externalUrl: z.string(),
    legalScope: z.string(),
    legalScopeLabel: z.string(),
    legalImpactLevel: z.string(),
    legalImpactLevelLabel: z.string(),
    effectiveFrom: dateSchema.nullable(),
    summaryForLearners: z.string(),
    summaryForSchools: z.string(),
    summaryForInstructors: z.string(),
    summaryForProfessionalDrivers: z.string(),
    lastVerifiedAt: dateTimeSchema.nullable(),
    checkedByName: z.string(),
    checkedByRole: z.string(),
    isLegalAlert: z.boolean(),
    legalAlertTitle: z.string(),
    legalAlertSummary: z.string(),
    legalAlertExpiresAt: dateTimeSchema.nullable(),
    contactEmail: z.string(),
    contactPhone: z.string(),
    city: z.string(),
    licenseCategory: z.string(),
    materialType: z.string(),
    materialTypeLabel: z.string(),
    learningCategory: z.string(),
    learningCategoryLabel: z.string(),
    courseStage: z.string(),
    courseStageLabel: z.string(),
    priceType: z.string(),
    priceTypeLabel: z.string(),
    materialDifficultyLevel: z.string(),
    materialDifficultyLevelLabel: z.string(),
    estimatedLearningMinutes: z.number().int().positive().nullable(),
    materialDurationRangeLabel: z.string(),
    learningGoal: z.string(),
    practiceTasks: z.string(),
    recommendedAfterProblem: z.string(),
    priceAmount: z.number().nonnegative().nullable(),
    priceCurrency: z.string(),
    purchaseUrl: z.string(),
    isDrivelyIntermediated: z.boolean(),
    requiresPayment: z.boolean().default(false),
    hasAccess: z.boolean().default(true),
    paymentSourceType: z.string().default(''),
    commercialLabel: z.string(),
    commercialLabelLabel: z.string(),
    authorRole: z.string(),
    authorCity: z.string(),
    authorSchoolName: z.string(),
    authorUrl: z.string(),
    authorBio: z.string(),
    authorVerificationStatus: z.string(),
    authorVerificationStatusLabel: z.string(),
    authorPublishedMaterialsCount: z.number().int().min(0),
    jobOfferType: z.string(),
    jobOfferTypeLabel: z.string(),
    jobContractType: z.string(),
    jobContractTypeLabel: z.string(),
    jobRequirements: z.string(),
    jobResponsibilities: z.string(),
    jobWorkMode: z.string(),
    jobWorkModeLabel: z.string(),
    jobWorkSystem: z.string(),
    jobSalary: z.string(),
    jobSalaryMin: z.number().int().nonnegative().nullable(),
    jobSalaryMax: z.number().int().nonnegative().nullable(),
    jobBenefits: z.string(),
    jobApplicationDeadline: dateSchema.nullable(),
    isRemoteRecruitment: z.boolean(),
    jobExperienceLevel: z.string(),
    jobExperienceLevelLabel: z.string(),
    moderationNote: z.string(),
    rejectionReason: z.string(),
    rejectionReasonLabel: z.string(),
    viewCount: z.number().int().min(0),
    ctaClickCount: z.number().int().min(0),
    tags: z.array(driverZoneFilterOptionSchema),
    createdAt: dateTimeSchema,
    updatedAt: dateTimeSchema,
});

export const driverZoneModerationSubmissionQueueResponseSchema = z.object({
    items: z.array(driverZoneModerationSubmissionSchema),
    totalCount: z.number().int().min(0),
});

export const driverZoneMySubmissionQueueResponseSchema = z.object({
    items: z.array(driverZoneModerationSubmissionSchema),
    totalCount: z.number().int().min(0),
});

export const driverZoneSubmissionModerationResponseSchema = z.object({
    uuid: z.uuid(),
    status: z.enum([
        'PENDING',
        'CHANGES_REQUESTED',
        'PUBLISHED',
        'REJECTED',
        'ARCHIVED',
    ]),
    statusLabel: z.string(),
    rejectionReason: z.string(),
    rejectionReasonLabel: z.string(),
});

export const driverZoneModerationReportSchema = z.object({
    reason: driverZoneContentReportReasonSchema,
    reasonLabel: z.string(),
    status: driverZoneContentReportStatusSchema,
    statusLabel: z.string(),
    note: z.string(),
    userEmail: z.email(),
    createdAt: dateTimeSchema,
    updatedAt: dateTimeSchema,
});

export const driverZoneModerationPostSchema = z.object({
    uuid: z.uuid(),
    kind: driverZonePostKindSchema,
    kindLabel: z.string(),
    status: z.enum([
        'PENDING',
        'CHANGES_REQUESTED',
        'PUBLISHED',
        'REJECTED',
        'ARCHIVED',
    ]),
    statusLabel: z.string(),
    title: z.string(),
    excerpt: z.string(),
    authorName: z.string(),
    organizationName: z.string(),
    city: z.string(),
    licenseCategory: z.string(),
    reportCount: z.number().int().min(0),
    viewCount: z.number().int().min(0),
    ctaClickCount: z.number().int().min(0),
    moderationNote: z.string(),
    publishedAt: dateTimeSchema.nullable(),
    updatedAt: dateTimeSchema,
    latestReports: z.array(driverZoneModerationReportSchema),
});

export const driverZoneModerationStatsBreakdownItemSchema = z.object({
    value: z.string(),
    label: z.string(),
    count: z.number().int().min(0),
});

export const driverZoneModerationStatsMostReportedPostSchema = z.object({
    uuid: z.uuid(),
    title: z.string(),
    kind: driverZonePostKindSchema,
    kindLabel: z.string(),
    reportCount: z.number().int().min(0),
});

export const driverZoneModerationStatsSchema = z.object({
    pendingSubmissionsCount: z.number().int().min(0),
    changesRequestedCount: z.number().int().min(0),
    reportedPostsCount: z.number().int().min(0),
    openReportsCount: z.number().int().min(0),
    publishedLast7DaysCount: z.number().int().min(0),
    rejectedLast7DaysCount: z.number().int().min(0),
    archivedLast7DaysCount: z.number().int().min(0),
    averageReviewHours: z.number().nonnegative().nullable(),
    oldestPendingSubmissionCreatedAt: dateTimeSchema.nullable(),
    mostReportedPost:
        driverZoneModerationStatsMostReportedPostSchema.nullable(),
    pendingByKind: z.array(driverZoneModerationStatsBreakdownItemSchema),
    rejectionReasons: z.array(driverZoneModerationStatsBreakdownItemSchema),
});

export const driverZoneModerationQueueResponseSchema = z.object({
    items: z.array(driverZoneModerationPostSchema),
    totalCount: z.number().int().min(0),
});

export const driverZoneModerationResolveResponseSchema = z.object({
    uuid: z.uuid(),
    status: z.enum([
        'PENDING',
        'CHANGES_REQUESTED',
        'PUBLISHED',
        'REJECTED',
        'ARCHIVED',
    ]),
    statusLabel: z.string(),
    resolvedCount: z.number().int().min(0),
});

export const driverZonePostsResponseSchema = z.object({
    items: z.array(driverZonePostSchema),
    totalCount: z.number().int().min(0),
});

export const driverZonePostKindOptionSchema = z.object({
    value: driverZonePostKindSchema,
    label: z.string(),
});

export const driverZonePostKindsResponseSchema = z.object({
    items: z.array(driverZonePostKindOptionSchema),
});

export const driverZonePostFilterOptionsSchema = z.object({
    licenseCategories: z.array(driverZoneFilterOptionSchema),
    cities: z.array(driverZoneFilterOptionSchema),
    materialTypes: z.array(driverZoneFilterOptionSchema),
    learningCategories: z.array(driverZoneFilterOptionSchema),
    courseStages: z.array(driverZoneFilterOptionSchema),
    priceTypes: z.array(driverZoneFilterOptionSchema),
    materialDifficultyLevels: z.array(driverZoneFilterOptionSchema),
    materialDurationRanges: z.array(driverZoneFilterOptionSchema),
    legalScopes: z.array(driverZoneFilterOptionSchema),
    legalImpactLevels: z.array(driverZoneFilterOptionSchema),
    contentFreshnessStatuses: z.array(driverZoneFilterOptionSchema),
    jobOfferTypes: z.array(driverZoneFilterOptionSchema),
    jobWorkModes: z.array(driverZoneFilterOptionSchema),
    employerVerificationStatuses: z.array(driverZoneFilterOptionSchema),
    jobContractTypes: z.array(driverZoneFilterOptionSchema),
    jobExperienceLevels: z.array(driverZoneFilterOptionSchema),
    jobSalaryRanges: z.array(driverZoneFilterOptionSchema),
    tags: z.array(driverZoneFilterOptionSchema),
});

export type DriverZonePost = z.infer<typeof driverZonePostSchema>;
export type DriverZonePostKind = z.infer<typeof driverZonePostKindSchema>;
export type DriverZoneJobOfferType = z.infer<
    typeof driverZoneJobOfferTypeSchema
>;
export type DriverZoneJobWorkMode = z.infer<typeof driverZoneJobWorkModeSchema>;
export type DriverZoneJobExperienceLevel = z.infer<
    typeof driverZoneJobExperienceLevelSchema
>;
export type DriverZoneEmployerVerificationStatus = z.infer<
    typeof driverZoneEmployerVerificationStatusSchema
>;
export type DriverZoneJobContractType = z.infer<
    typeof driverZoneJobContractTypeSchema
>;
export type DriverZoneJobSalaryRange = z.infer<
    typeof driverZoneJobSalaryRangeSchema
>;
export type DriverZoneMaterialType = z.infer<
    typeof driverZoneMaterialTypeSchema
>;
export type DriverZoneLearningCategory = z.infer<
    typeof driverZoneLearningCategorySchema
>;
export type DriverZoneCourseStage = z.infer<typeof driverZoneCourseStageSchema>;
export type DriverZoneMaterialPriceType = z.infer<
    typeof driverZoneMaterialPriceTypeSchema
>;
export type DriverZoneMaterialDifficultyLevel = z.infer<
    typeof driverZoneMaterialDifficultyLevelSchema
>;
export type DriverZoneMaterialDurationRange = z.infer<
    typeof driverZoneMaterialDurationRangeSchema
>;
export type DriverZoneCommercialLabel = z.infer<
    typeof driverZoneCommercialLabelSchema
>;
export type DriverZoneAuthorVerificationStatus = z.infer<
    typeof driverZoneAuthorVerificationStatusSchema
>;
export type DriverZoneLegalUpdateScope = z.infer<
    typeof driverZoneLegalUpdateScopeSchema
>;
export type DriverZoneLegalImpactLevel = z.infer<
    typeof driverZoneLegalImpactLevelSchema
>;
export type DriverZoneContentFreshnessStatus = z.infer<
    typeof driverZoneContentFreshnessStatusSchema
>;
export type DriverZonePostSort = z.infer<typeof driverZonePostSortSchema>;
export type DriverZoneModerationAction = z.infer<
    typeof driverZoneModerationActionSchema
>;
export type DriverZoneSubmissionModerationAction = z.infer<
    typeof driverZoneSubmissionModerationActionSchema
>;
export type DriverZoneSubmissionRejectionReason = z.infer<
    typeof driverZoneSubmissionRejectionReasonSchema
>;
export type DriverZoneContentReportStatus = z.infer<
    typeof driverZoneContentReportStatusSchema
>;
export type DriverZoneContentReportReason = z.infer<
    typeof driverZoneContentReportReasonSchema
>;
export type MaterialRatingFormData = z.infer<typeof materialRatingFormSchema>;
export type SubmissionModerationFormData = z.infer<
    typeof submissionModerationFormSchema
>;
export type ContentReportFormData = z.infer<typeof contentReportFormSchema>;
export type ContentReportResponse = z.infer<typeof contentReportResponseSchema>;
export type DriverZoneModerationSubmission = z.infer<
    typeof driverZoneModerationSubmissionSchema
>;
export type DriverZoneModerationSubmissionQueueResponse = z.infer<
    typeof driverZoneModerationSubmissionQueueResponseSchema
>;
export type DriverZoneMySubmissionQueueResponse = z.infer<
    typeof driverZoneMySubmissionQueueResponseSchema
>;
export type DriverZoneSubmissionModerationResponse = z.infer<
    typeof driverZoneSubmissionModerationResponseSchema
>;
export type DriverZoneModerationReport = z.infer<
    typeof driverZoneModerationReportSchema
>;
export type DriverZoneModerationPost = z.infer<
    typeof driverZoneModerationPostSchema
>;
export type DriverZoneModerationStatsBreakdownItem = z.infer<
    typeof driverZoneModerationStatsBreakdownItemSchema
>;
export type DriverZoneModerationStatsMostReportedPost = z.infer<
    typeof driverZoneModerationStatsMostReportedPostSchema
>;
export type DriverZoneModerationStats = z.infer<
    typeof driverZoneModerationStatsSchema
>;
export type DriverZoneModerationQueueResponse = z.infer<
    typeof driverZoneModerationQueueResponseSchema
>;
export type DriverZoneModerationResolveResponse = z.infer<
    typeof driverZoneModerationResolveResponseSchema
>;
export type DriverZonePostsResponse = z.infer<
    typeof driverZonePostsResponseSchema
>;
export type DriverZonePostKindOption = z.infer<
    typeof driverZonePostKindOptionSchema
>;
export type DriverZoneFilterOption = z.infer<
    typeof driverZoneFilterOptionSchema
>;
export type DriverZonePostFilterOptions = z.infer<
    typeof driverZonePostFilterOptionsSchema
>;

export type EducationalMaterialSubmissionFormData = z.infer<
    typeof educationalMaterialSubmissionFormSchema
>;
export type JobOfferSubmissionFormData = z.infer<
    typeof jobOfferSubmissionFormSchema
>;
