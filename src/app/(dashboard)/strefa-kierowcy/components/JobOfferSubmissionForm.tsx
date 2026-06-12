'use client';

import { useEffect } from 'react';

import type { SelectOption } from '@/components/select';
import { Card, CardContent } from '@/components/ui/card';
import { Form } from '@/components/ui/form';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import { driverZoneRoutes } from '@/lib/routes';

import { submitJobOffer } from '../lib/actions';
import { jobOfferSubmissionFormSchema } from '../lib/schemas';
import { DriverZonePublicationRules } from './DriverZonePublicationRules';
import { DriverZoneSubmissionFormActions } from './submission-forms/DriverZoneSubmissionFormActions';
import { JobOfferContactSection } from './submission-forms/JobOfferContactSection';
import { JobOfferDescriptionSection } from './submission-forms/JobOfferDescriptionSection';
import { JobOfferRequirementsSection } from './submission-forms/JobOfferRequirementsSection';
import { JobOfferWorkConditionsSection } from './submission-forms/JobOfferWorkConditionsSection';
import { JOB_OFFER_SUBMISSION_DEFAULT_VALUES } from './submission-forms/defaultValues';

interface JobOfferSubmissionFormProps {
    licenseCategoryOptions: SelectOption[];
    tagOptions: SelectOption[];
}

export const JobOfferSubmissionForm = ({
    licenseCategoryOptions,
    tagOptions,
}: JobOfferSubmissionFormProps) => {
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: submitJobOffer,
            schema: jobOfferSubmissionFormSchema,
            defaultFormValues: JOB_OFFER_SUBMISSION_DEFAULT_VALUES,
        });

    useFormStateToast(state);

    useEffect(() => {
        if (!state.success) return;
        form.reset(JOB_OFFER_SUBMISSION_DEFAULT_VALUES);
    }, [form, state.success]);

    return (
        <Card>
            <CardContent className="pt-6">
                <Form {...form}>
                    <form
                        ref={formRef}
                        onSubmit={handleSubmit}
                        className="space-y-8"
                        noValidate
                    >
                        <DriverZonePublicationRules variant="jobOffer" />
                        <JobOfferDescriptionSection />
                        <JobOfferWorkConditionsSection
                            licenseCategoryOptions={licenseCategoryOptions}
                        />
                        <JobOfferRequirementsSection />
                        <JobOfferContactSection tagOptions={tagOptions} />
                        <DriverZoneSubmissionFormActions
                            cancelHref={driverZoneRoutes.jobOffers.format()}
                            pending={pending}
                        />
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
};
