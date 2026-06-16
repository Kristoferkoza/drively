import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import { appendQueryString, searchRoutes } from '@/lib/routes';

import { clearCourseCheckoutDraft } from '../../../lib/course-checkout-draft';
import type { SelectedCourseExtra } from '../../../lib/course-extra-selection';
import type { SelectedCourseServiceAddon } from '../../../lib/course-service-addon-selection';
import { createCourseEnrollmentAction } from '../../lib/actions';
import type { CourseCheckoutInput } from '../../lib/schemas';

interface UseCourseEnrollmentSubmitParams {
    courseUuid: string;
    selectedInstructorUuid: string | null;
    selectedExtras: SelectedCourseExtra[];
    selectedServiceAddons: SelectedCourseServiceAddon[];
    selectedVariantUuid: string | null;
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
    selectedExtras,
    selectedServiceAddons,
    selectedVariantUuid,
}: UseCourseEnrollmentSubmitParams) => {
    const router = useRouter();
    const [isProcessing, setIsProcessing] = useState(false);
    const [, startEnrollmentTransition] = useTransition();

    const handleEnrollment = (values: CourseCheckoutInput) => {
        if (isProcessing) return;

        setIsProcessing(true);

        startEnrollmentTransition(async () => {
            const result = await createCourseEnrollmentAction({
                courseUuid,
                selectedInstructorUuid,
                selectedExtras,
                selectedServiceAddons,
                selectedVariantUuid,
                ...values,
            });

            if (!result.success) {
                setIsProcessing(false);
                toast.error('Nie udało się zapisać na kurs', {
                    description:
                        result.message ??
                        'Spróbuj ponownie za chwilę albo wybierz inny kurs.',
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
        handleEnrollment,
    };
};
