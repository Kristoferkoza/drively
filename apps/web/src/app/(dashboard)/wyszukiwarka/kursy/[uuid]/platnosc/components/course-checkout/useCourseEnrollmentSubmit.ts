import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import type { CourseTheoryMode } from '@/lib/course-theory-options';
import { appendQueryString, searchRoutes } from '@/lib/routes';

import { clearCourseCheckoutDraft } from '../../../lib/course-checkout-draft';
import type { SelectedCourseServiceAddon } from '../../../lib/course-service-addon-selection';
import { createCourseEnrollmentAction } from '../../lib/actions';
import type { CourseCheckoutInput } from '../../lib/schemas';

interface UseCourseEnrollmentSubmitParams {
    courseUuid: string;
    selectedInstructorUuid: string | null;
    selectedServiceAddons: SelectedCourseServiceAddon[];
    selectedVariantUuid: string | null;
    selectedTheoryMode: CourseTheoryMode | null;
}

const buildCourseCheckoutSuccessUrl = ({
    courseUuid,
    enrollmentUuid,
    paymentReference,
}: {
    courseUuid: string;
    enrollmentUuid?: string;
    paymentReference?: string;
}) => {
    const params = new URLSearchParams();
    if (enrollmentUuid) {
        params.set('enrollment', enrollmentUuid);
    }
    if (paymentReference) {
        params.set('payment', paymentReference);
    }

    return appendQueryString(
        searchRoutes.courseCheckoutSuccess.format({ courseUuid }),
        params.toString(),
    );
};

export const useCourseEnrollmentSubmit = ({
    courseUuid,
    selectedInstructorUuid,
    selectedServiceAddons,
    selectedVariantUuid,
    selectedTheoryMode,
}: UseCourseEnrollmentSubmitParams) => {
    const router = useRouter();
    const [isProcessing, setIsProcessing] = useState(false);
    // QA-WEB-083. The toast alone used to be the only record of a checkout
    // failure and it auto-dismissed after a few seconds, leaving the same
    // screen with an active pay button and no visible reason. This mirrors it
    // in a state that stays on screen until the next attempt.
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [, startEnrollmentTransition] = useTransition();

    const handleEnrollment = (values: CourseCheckoutInput) => {
        if (isProcessing) return;

        setIsProcessing(true);
        setSubmitError(null);

        startEnrollmentTransition(async () => {
            const result = await createCourseEnrollmentAction({
                courseUuid,
                selectedInstructorUuid,
                selectedServiceAddons,
                selectedVariantUuid,
                selectedTheoryMode,
                ...values,
            });

            if (!result.success) {
                setIsProcessing(false);
                const message =
                    result.message ??
                    'Spróbuj ponownie za chwilę albo wybierz inny kurs.';
                setSubmitError(message);
                toast.error('Nie udało się zapisać na kurs', {
                    description: message,
                });
                return;
            }

            clearCourseCheckoutDraft(courseUuid);

            router.push(
                buildCourseCheckoutSuccessUrl({
                    courseUuid,
                    enrollmentUuid: result.enrollmentUuid,
                    paymentReference: result.paymentReference,
                }),
            );
        });
    };

    return {
        isProcessing,
        submitError,
        handleEnrollment,
    };
};
