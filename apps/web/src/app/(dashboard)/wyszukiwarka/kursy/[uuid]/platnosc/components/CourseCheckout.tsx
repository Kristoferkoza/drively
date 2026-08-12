'use client';

import { useEffect, useMemo, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';

import { Form } from '@/components/ui/form';

import { useIsClient } from '@/hooks/use-is-client';
import type { LicenseCategoryCode } from '@/lib/category';
import type { CourseTheoryMode } from '@/lib/course-theory-options';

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
import { sanitizeCourseTheoryMode } from '../../lib/course-theory-selection';
import {
    getCourseTheoryHours,
    getSelectedCourseVariant,
} from '../../lib/course-variant-selection';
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

interface CourseCheckoutSelectionState {
    selectedInstructorUuid: string | null;
    storedSelectedVariantUuid: string | null;
    selectedServiceAddons: SelectedCourseServiceAddon[];
    selectedTheoryMode: CourseTheoryMode | null;
}

const getInitialCourseCheckoutSelection = (
    course: SchoolCourse,
): CourseCheckoutSelectionState => {
    const hasStoredDraft = hasCourseCheckoutDraft(course.uuid);
    const draft = readCourseCheckoutDraft(course.uuid);
    const allowedInstructors = new Set(
        course.instructors.map((item) => item.uuid),
    );
    const selectedDraftVariant = getSelectedCourseVariant(
        course,
        draft.selectedVariantUuid ?? '',
    );
    const selectedTheoryHours = getCourseTheoryHours(
        course,
        selectedDraftVariant,
    );

    return {
        selectedInstructorUuid:
            draft.selectedInstructorUuid &&
            allowedInstructors.has(draft.selectedInstructorUuid)
                ? draft.selectedInstructorUuid
                : null,
        storedSelectedVariantUuid: selectedDraftVariant?.uuid ?? null,
        selectedServiceAddons: hasStoredDraft
            ? sanitizeCourseServiceAddonSelection(
                  course.serviceAddons,
                  draft.selectedServiceAddons,
              )
            : getDefaultCourseServiceAddonSelection(course.serviceAddons),
        selectedTheoryMode: sanitizeCourseTheoryMode(
            course.theoryOptions,
            selectedTheoryHours,
            draft.selectedTheoryMode,
        ),
    };
};

export const CourseCheckout = ({ course, category }: CourseCheckoutProps) => {
    const isClient = useIsClient();

    if (!isClient) return null;

    return (
        <CourseCheckoutContent
            key={course.uuid}
            course={course}
            category={category}
        />
    );
};

const CourseCheckoutContent = ({ course, category }: CourseCheckoutProps) => {
    const initialSelection = getInitialCourseCheckoutSelection(course);
    const [selectedInstructorUuid] = useState(
        initialSelection.selectedInstructorUuid,
    );
    const [storedSelectedVariantUuid] = useState(
        initialSelection.storedSelectedVariantUuid,
    );
    const [selectedServiceAddons] = useState(
        initialSelection.selectedServiceAddons,
    );
    const [selectedTheoryMode] = useState(initialSelection.selectedTheoryMode);

    const selectedVariant = useMemo(
        () => getSelectedCourseVariant(course, storedSelectedVariantUuid ?? ''),
        [course, storedSelectedVariantUuid],
    );
    const selectedVariantUuid = selectedVariant?.uuid ?? null;

    useEffect(() => {
        saveCourseCheckoutDraft(course.uuid, {
            selectedInstructorUuid,
            selectedVariantUuid,
            selectedServiceAddons,
            selectedTheoryMode,
        });
    }, [
        course.uuid,
        selectedInstructorUuid,
        selectedServiceAddons,
        selectedTheoryMode,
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
        selectedTheoryOption,
        totalPrice,
    } = useCourseCheckoutSelection({
        course,
        selectedInstructorUuid,
        selectedServiceAddons,
        selectedVariant,
        selectedTheoryMode,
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
        selectedTheoryMode,
    });

    // A validated code that lowers the price is applied server-side at
    // enrollment (handleEnrollment forwards promotionCode), so the summary and
    // the pay button must show the amount that will actually be charged, not the
    // pre-discount price the promotion card already contradicts.
    const effectiveTotalPrice =
        promotionPreview && promotionPreview.discountAmount > 0
            ? promotionPreview.finalAmount
            : totalPrice;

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
                method="post"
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
                    selectedTheoryOption={selectedTheoryOption}
                    totalPrice={effectiveTotalPrice}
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
                    totalPrice={effectiveTotalPrice}
                    canProceed={canProceed}
                    isProcessing={isProcessing}
                />
            </form>
        </Form>
    );
};
