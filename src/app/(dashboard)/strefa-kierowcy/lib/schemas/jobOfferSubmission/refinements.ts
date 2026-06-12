import {
    DRIVER_ZONE_MAX_INLINE_LINKS,
    getDriverZoneInlineUrlCount,
    hasBlockedDriverZonePhrase,
    usesBlockedDriverZoneDomain,
} from '../submissionValidation';
import type {
    JobOfferSubmissionIssuePath,
    JobOfferSubmissionValidationContext,
    JobOfferSubmissionValidationValue,
} from './types';

const getJobOfferTextValues = (value: JobOfferSubmissionValidationValue) => [
    value.title,
    value.excerpt,
    value.content,
    value.employerDescription,
    value.jobRequirements,
    value.jobResponsibilities,
    value.jobBenefits,
];

const getJobOfferUrlValues = (
    value: JobOfferSubmissionValidationValue,
): Array<[JobOfferSubmissionIssuePath[number], string]> => [
    ['employerWebsiteUrl', value.employerWebsiteUrl],
    ['externalUrl', value.externalUrl],
];

const getJobOfferTextFieldValues = (
    value: JobOfferSubmissionValidationValue,
): Array<[JobOfferSubmissionIssuePath[number], string]> => [
    ['title', value.title],
    ['excerpt', value.excerpt],
    ['content', value.content],
    ['employerDescription', value.employerDescription],
    ['jobRequirements', value.jobRequirements],
    ['jobResponsibilities', value.jobResponsibilities],
    ['jobBenefits', value.jobBenefits],
];

export const hasJobOfferContactMethod = (
    value: JobOfferSubmissionValidationValue,
) => Boolean(value.externalUrl || value.contactEmail || value.contactPhone);

export const hasCompleteJobOfferSalaryRange = (
    value: JobOfferSubmissionValidationValue,
) => (value.jobSalaryMin === null) === (value.jobSalaryMax === null);

export const hasValidJobOfferSalaryRange = (
    value: JobOfferSubmissionValidationValue,
) =>
    value.jobSalaryMin === null ||
    value.jobSalaryMax === null ||
    value.jobSalaryMin <= value.jobSalaryMax;

export const validateJobOfferSubmissionContent = (
    value: JobOfferSubmissionValidationValue,
    ctx: JobOfferSubmissionValidationContext,
) => {
    if (
        getDriverZoneInlineUrlCount(getJobOfferTextValues(value)) >
        DRIVER_ZONE_MAX_INLINE_LINKS
    ) {
        ctx.addIssue({
            code: 'custom',
            path: ['content'],
            message:
                'Zgłoszenie może zawierać maksymalnie 3 linki w opisach. Najważniejsze adresy podaj w dedykowanych polach formularza.',
        });
    }

    getJobOfferUrlValues(value).forEach(([path, url]) => {
        if (url && usesBlockedDriverZoneDomain(url)) {
            ctx.addIssue({
                code: 'custom',
                path: [path],
                message:
                    'Nie używaj skracaczy URL. Podaj pełny, docelowy adres strony.',
            });
        }
    });

    getJobOfferTextFieldValues(value).forEach(([path, fieldValue]) => {
        if (fieldValue && hasBlockedDriverZonePhrase(fieldValue)) {
            ctx.addIssue({
                code: 'custom',
                path: [path],
                message:
                    'To pole zawiera obietnicę albo sformułowanie, którego nie można publikować w Strefie kierowcy.',
            });
        }
    });
};
