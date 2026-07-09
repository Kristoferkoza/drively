import { z } from 'zod';

import {
    jobOfferCompensationFields,
    jobOfferDescriptionFields,
    jobOfferEmployerFields,
    jobOfferLocationFields,
    jobOfferTagFields,
    jobOfferWorkFields,
} from './jobOfferSubmission/fieldGroups';
import {
    hasCompleteJobOfferSalaryRange,
    hasJobOfferContactMethod,
    hasValidJobOfferSalaryRange,
    validateJobOfferSubmissionContent,
} from './jobOfferSubmission/refinements';

export const jobOfferSubmissionFormSchema = z
    .object({
        ...jobOfferDescriptionFields,
        ...jobOfferEmployerFields,
        ...jobOfferLocationFields,
        ...jobOfferWorkFields,
        ...jobOfferCompensationFields,
        ...jobOfferTagFields,
    })
    .refine(hasJobOfferContactMethod, {
        message: 'Podaj przynajmniej jedną metodę kontaktu.',
        path: ['externalUrl'],
    })
    .refine(hasCompleteJobOfferSalaryRange, {
        message: 'Podaj obie granice wynagrodzenia albo zostaw obie puste.',
        path: ['jobSalaryMax'],
    })
    .refine(hasValidJobOfferSalaryRange, {
        message: 'Górna granica wynagrodzenia nie może być niższa od dolnej.',
        path: ['jobSalaryMax'],
    })
    .superRefine(validateJobOfferSubmissionContent);

export type JobOfferSubmissionFormData = z.infer<
    typeof jobOfferSubmissionFormSchema
>;
