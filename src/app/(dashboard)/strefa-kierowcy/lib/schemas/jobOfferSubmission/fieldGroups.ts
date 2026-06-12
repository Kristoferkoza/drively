import { z } from 'zod';

import {
    driverZoneJobContractTypeSchema,
    driverZoneJobExperienceLevelSchema,
    driverZoneJobOfferTypeSchema,
    driverZoneJobWorkModeSchema,
} from '../enums';
import {
    optionalBooleanSchema,
    optionalDateStringSchema,
    optionalEmailSchema,
    optionalSalaryAmountSchema,
    optionalUrlSchema,
} from '../submissionValidation';

export const jobOfferDescriptionFields = {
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
};

export const jobOfferEmployerFields = {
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
};

export const jobOfferLocationFields = {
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
};

export const jobOfferWorkFields = {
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
    jobExperienceLevel: z
        .union([driverZoneJobExperienceLevelSchema, z.literal('')])
        .refine(Boolean, { message: 'Wybierz wymagane doświadczenie.' }),
};

export const jobOfferCompensationFields = {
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
};

export const jobOfferTagFields = {
    tags: z.array(z.string()).default([]),
};
