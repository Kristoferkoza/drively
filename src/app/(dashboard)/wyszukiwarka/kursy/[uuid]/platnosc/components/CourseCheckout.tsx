'use client';

import { useEffect, useMemo, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';

import { Form } from '@/components/ui/form';

import type { LicenseCategoryCode } from '@/lib/category';

import {
    hasCourseCheckoutDraft,
    readCourseCheckoutDraft,
    saveCourseCheckoutDraft,
} from '../../lib/course-checkout-draft';
import {
    getDefaultCourseServiceAddonSelection,
    sanitizeCourseServiceAddonSelection,
    type SelectedCourseServiceAddon,
} from '../../lib/course-service-addon-selection';
import { getSelectedCourseVariant } from '../../lib/course-variant-selection';
import type { SchoolCourse } from '../../lib/schemas';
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
}

export const CourseCheckout = ({ course, category }: CourseCheckoutProps) => {
    const [selectedInstructorUuid, setSelectedInstructorUuid] = useState<
        string | null
    >(null);
    const [storedSelectedVariantUuid, setStoredSelectedVariantUuid] = useState<
        string | null
    >(null);
    const [selectedServiceAddons, setSelectedServiceAddons] = useState<
        SelectedCourseServiceAddon[]
    >([]);
    const [isDraftHydrated, setIsDraftHydrated] = useState(false);

    const selectedVariant = useMemo(
        () => getSelectedCourseVariant(course, storedSelectedVariantUuid ?? ''),
        [course, storedSelectedVariantUuid],
    );
    const selectedVariantUuid = selectedVariant?.uuid ?? null;

    useEffect(() => {
        const hasStoredDraft = hasCourseCheckoutDraft(course.uuid);
        const draft = readCourseCheckoutDraft(course.uuid);
        const allowedInstructors = new Set(
            course.instructors.map((item) => item.uuid),
        );
        const selectedDraftVariant = getSelectedCourseVariant(
            course,
            draft.selectedVariantUuid ?? '',
        );

        setSelectedInstructorUuid(
            draft.selectedInstructorUuid &&
                allowedInstructors.has(draft.selectedInstructorUuid)
                ? draft.selectedInstructorUuid
                : null,
        );
        setStoredSelectedVariantUuid(selectedDraftVariant?.uuid ?? null);
        setSelectedServiceAddons(
            hasStoredDraft
                ? sanitizeCourseServiceAddonSelection(
                      course.serviceAddons,
                      draft.selectedServiceAddons,
                  )
                : getDefaultCourseServiceAddonSelection(course.serviceAddons),
        );
        setIsDraftHydrated(true);
    }, [course]);

    useEffect(() => {
        if (!isDraftHydrated) return;

        saveCourseCheckoutDraft(course.uuid, {
            selectedInstructorUuid,
            selectedVariantUuid,
            selectedServiceAddons,
        });
    }, [
        course.uuid,
        isDraftHydrated,
        selectedInstructorUuid,
        selectedServiceAddons,
        selectedVariantUuid,
    ]);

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

    const {
        selectedServiceAddons: selectedServiceAddonDetails,
        selectedInstructorName,
        totalPrice,
    } = useCourseCheckoutSelection({
        course,
        selectedInstructorUuid,
        selectedServiceAddons,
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

    const enrollmentSelectedServiceAddons = useMemo(
        () =>
            selectedServiceAddonDetails.map(({ addon, quantity }) => ({
                uuid: addon.uuid,
                quantity,
            })),
        [selectedServiceAddonDetails],
    );

    const { isProcessing, handleEnrollment } = useCourseEnrollmentSubmit({
        courseUuid: course.uuid,
        selectedInstructorUuid,
        selectedServiceAddons: enrollmentSelectedServiceAddons,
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
                <CheckoutHeader courseUuid={course.uuid} />

                <OrderSummaryCard
                    course={course}
                    category={category}
                    selectedServiceAddons={selectedServiceAddonDetails}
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
