import { z } from 'zod';

import {
    driverZoneJobContractTypeSchema,
    driverZoneJobExperienceLevelSchema,
    driverZoneJobOfferTypeSchema,
    driverZoneJobWorkModeSchema,
} from './enums';
import {
    DRIVER_ZONE_MAX_INLINE_LINKS,
    getDriverZoneInlineUrlCount,
    hasBlockedDriverZonePhrase,
    optionalBooleanSchema,
    optionalDateStringSchema,
    optionalEmailSchema,
    optionalSalaryAmountSchema,
    optionalUrlSchema,
    usesBlockedDriverZoneDomain,
} from './submissionValidation';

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

export type JobOfferSubmissionFormData = z.infer<
    typeof jobOfferSubmissionFormSchema
>;
