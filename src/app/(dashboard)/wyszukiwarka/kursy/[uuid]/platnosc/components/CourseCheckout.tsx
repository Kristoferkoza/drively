'use client';

import { useMemo } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';

import { Form } from '@/components/ui/form';

import type { LicenseCategoryCode } from '@/lib/category';

import type { CourseVariant, SchoolCourse } from '../../lib/schemas';
import { courseCheckoutSchema, type CourseCheckoutInput } from '../lib/schemas';
import { CheckoutHeader } from './CheckoutHeader';
import { CoursePromotionCodeCard } from './CoursePromotionCodeCard';
import { OrderSummaryCard } from './OrderSummaryCard';
import { PayCTA } from './PayCTA';
import { TermsCard } from './TermsCard';
import { useCourseCheckoutSelection } from './course-checkout/useCourseCheckoutSelection';
import { useCourseEnrollmentSubmit } from './course-checkout/useCourseEnrollmentSubmit';
import { useCoursePromotionPreview } from './course-checkout/useCoursePromotionPreview';

interface CourseCheckoutProps {
    course: SchoolCourse;
    category: LicenseCategoryCode;
    selectedInstructorUuid: string | null;
    selectedExtraUuids: string[];
    selectedVariant: CourseVariant | null;
    selectedVariantUuid: string | null;
}

export const CourseCheckout = ({
    course,
    category,
    selectedInstructorUuid,
    selectedExtraUuids,
    selectedVariant,
    selectedVariantUuid,
}: CourseCheckoutProps) => {
    const form = useForm<CourseCheckoutInput>({
        resolver: zodResolver(courseCheckoutSchema),
        defaultValues: {
            acceptedTerms: false,
            acceptedPolicy: false,
            promotionCode: '',
        },
    });

    const [acceptedTerms, acceptedPolicy, promotionCode] = useWatch({
        control: form.control,
        name: ['acceptedTerms', 'acceptedPolicy', 'promotionCode'],
    });

    const { selectedExtras, selectedInstructorName, totalPrice } =
        useCourseCheckoutSelection({
            course,
            selectedInstructorUuid,
            selectedExtraUuids,
            selectedVariant,
        });

    const {
        promotionPreview,
        promotionError,
        isPreviewPending,
        clearPromotionPreview,
        previewPromotionCode,
    } = useCoursePromotionPreview({
        courseUuid: course.uuid,
        totalPrice,
    });

    const { isProcessing, handleEnrollment } = useCourseEnrollmentSubmit({
        courseUuid: course.uuid,
        selectedInstructorUuid,
        selectedExtraUuids,
        selectedVariantUuid,
    });

    const canProceed = acceptedTerms === true && acceptedPolicy === true;
    const isPromotionPreviewDisabled = useMemo(
        () => isPreviewPending || !promotionCode?.trim(),
        [isPreviewPending, promotionCode],
    );

    const promotionCodeField = form.register('promotionCode', {
        setValueAs: (value) =>
            typeof value === 'string' ? value.trim().toUpperCase() : value,
        onChange: clearPromotionPreview,
    });

    return (
        <Form {...form}>
            <form
                className="mx-auto w-full space-y-6 px-4"
                noValidate
                onSubmit={form.handleSubmit(handleEnrollment)}
            >
                <CheckoutHeader
                    courseUuid={course.uuid}
                    category={category}
                    selectedInstructorUuid={selectedInstructorUuid}
                    selectedExtraUuids={selectedExtraUuids}
                    selectedVariantUuid={selectedVariantUuid}
                />

                <OrderSummaryCard
                    course={course}
                    category={category}
                    selectedExtras={selectedExtras}
                    selectedInstructorName={selectedInstructorName}
                    selectedVariant={selectedVariant}
                    totalPrice={totalPrice}
                />

                <TermsCard control={form.control} />

                <CoursePromotionCodeCard
                    promotionCodeField={promotionCodeField}
                    promotionPreview={promotionPreview}
                    promotionError={promotionError}
                    isPreviewPending={isPreviewPending}
                    isPreviewDisabled={isPromotionPreviewDisabled}
                    onPreview={() =>
                        previewPromotionCode(form.getValues('promotionCode'))
                    }
                />

                <PayCTA
                    totalPrice={totalPrice}
                    canProceed={canProceed}
                    isProcessing={isProcessing}
                />
            </form>
        </Form>
    );
};
