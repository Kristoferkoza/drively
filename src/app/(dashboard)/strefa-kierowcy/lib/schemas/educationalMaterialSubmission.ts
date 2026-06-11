import { z } from 'zod';

import {
    driverZoneCommercialLabelSchema,
    driverZoneCourseStageSchema,
    driverZoneLearningCategorySchema,
    driverZoneMaterialDifficultyLevelSchema,
    driverZoneMaterialPriceTypeSchema,
    driverZoneMaterialTypeSchema,
} from './enums';
import {
    DRIVER_ZONE_MAX_INLINE_LINKS,
    getDriverZoneInlineUrlCount,
    hasBlockedDriverZonePhrase,
    optionalBooleanSchema,
    optionalPriceAmountSchema,
    optionalUrlSchema,
    usesBlockedDriverZoneDomain,
} from './submissionValidation';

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

export type EducationalMaterialSubmissionFormData = z.infer<
    typeof educationalMaterialSubmissionFormSchema
>;
