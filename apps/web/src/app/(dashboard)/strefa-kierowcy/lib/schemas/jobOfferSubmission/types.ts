import type { z } from 'zod';

export type JobOfferSubmissionIssuePath = [
    keyof JobOfferSubmissionValidationValue,
];

export type JobOfferSubmissionValidationContext = z.RefinementCtx;

export type JobOfferSubmissionValidationValue = {
    title: string;
    excerpt: string;
    content: string;
    organizationName: string;
    employerDescription: string;
    employerWebsiteUrl: string;
    externalUrl: string;
    contactEmail: string;
    contactPhone: string;
    city: string;
    licenseCategory: string;
    jobOfferType: string;
    jobContractType: string;
    jobRequirements: string;
    jobResponsibilities: string;
    jobWorkMode: string;
    jobWorkSystem: string;
    jobSalary: string;
    jobSalaryMin: number | null;
    jobSalaryMax: number | null;
    jobBenefits: string;
    jobApplicationDeadline: string;
    isRemoteRecruitment: boolean;
    jobExperienceLevel: string;
    tags: string[];
};
