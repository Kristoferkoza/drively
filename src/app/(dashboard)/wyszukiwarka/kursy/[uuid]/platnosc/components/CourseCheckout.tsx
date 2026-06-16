'use client';

import { useEffect, useMemo, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';

import { Form } from '@/components/ui/form';

import type { LicenseCategoryCode } from '@/lib/category';

import {
    readCourseExtraSelection,
    sanitizeCourseExtraSelection,
    saveCourseExtraSelection,
    type SelectedCourseExtra,
} from '../../lib/course-extra-selection';
import {
    readCourseServiceAddonSelection,
    sanitizeCourseServiceAddonSelection,
    saveCourseServiceAddonSelection,
    type SelectedCourseServiceAddon,
} from '../../lib/course-service-addon-selection';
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
    selectedVariant: CourseVariant | null;
    selectedVariantUuid: string | null;
}

export const CourseCheckout = ({
    course,
    category,
    selectedInstructorUuid,
    selectedVariant,
    selectedVariantUuid,
}: CourseCheckoutProps) => {
    const [selectedExtras, setSelectedExtras] = useState<SelectedCourseExtra[]>(
        [],
    );
    const [selectedServiceAddons, setSelectedServiceAddons] = useState<
        SelectedCourseServiceAddon[]
    >([]);
    const [areExtrasHydrated, setAreExtrasHydrated] = useState(false);

    useEffect(() => {
        const storedExtrasSelection = readCourseExtraSelection(course.uuid);
        const storedServiceAddonSelection = readCourseServiceAddonSelection(
            course.uuid,
        );

        setSelectedExtras(
            sanitizeCourseExtraSelection(
                course.courseExtras,
                storedExtrasSelection,
            ),
        );
        setSelectedServiceAddons(
            sanitizeCourseServiceAddonSelection(
                course.serviceAddons,
                storedServiceAddonSelection,
            ),
        );
        setAreExtrasHydrated(true);
    }, [course.courseExtras, course.serviceAddons, course.uuid]);

    useEffect(() => {
        if (!areExtrasHydrated) return;

        saveCourseExtraSelection(course.uuid, selectedExtras);
        saveCourseServiceAddonSelection(course.uuid, selectedServiceAddons);
    }, [areExtrasHydrated, course.uuid, selectedExtras, selectedServiceAddons]);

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
        selectedExtras: selectedExtraDetails,
        selectedServiceAddons: selectedServiceAddonDetails,
        selectedInstructorName,
        totalPrice,
    } = useCourseCheckoutSelection({
        course,
        selectedInstructorUuid,
        selectedExtras,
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

    const enrollmentSelectedExtras = useMemo(
        () =>
            selectedExtraDetails.map(({ extra, quantity }) => ({
                uuid: extra.uuid,
                quantity,
            })),
        [selectedExtraDetails],
    );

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
        selectedExtras: enrollmentSelectedExtras,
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
                <CheckoutHeader
                    courseUuid={course.uuid}
                    category={category}
                    selectedInstructorUuid={selectedInstructorUuid}
                    selectedVariantUuid={selectedVariantUuid}
                />

                <OrderSummaryCard
                    course={course}
                    category={category}
                    selectedExtras={selectedExtraDetails}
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
