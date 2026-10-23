'use client';

import { useMemo } from 'react';

import { useIsClient } from '@/hooks/use-is-client';
import type { CourseTheoryMode } from '@/lib/course-theory-options';
import { searchRoutes } from '@/lib/routes';

import { getCoursePurchaseUnavailableReason } from '../lib/course-purchase-availability';
import { normalizeCourseServiceAddonQuantity } from '../lib/course-service-addon-selection';
import {
    getCourseTheoryOptionChoices,
    sanitizeCourseTheoryMode,
} from '../lib/course-theory-selection';
import {
    getCourseTheoryHours,
    getSelectedCourseVariant,
} from '../lib/course-variant-selection';
import type { SchoolCourse } from '../lib/schemas';
import { useCourseCheckoutDraft } from '../lib/use-course-checkout-draft';
import { useCourseCheckoutSelection } from '../lib/use-course-checkout-selection';
import { CourseEnrollmentHeader } from './CourseEnrollmentHeader';
import { CourseRequirementsCard } from './CourseRequirementsCard';
import { CourseServiceAddonsSection } from './CourseServiceAddonsSection';
import { CourseTheoryOptionsSection } from './CourseTheoryOptionsSection';
import { CourseVariantsSection } from './CourseVariantsSection';
import { EnrollmentCTA } from './EnrollmentCTA';
import { EnrollmentSummaryCard } from './EnrollmentSummaryCard';
import { SelectedCourseCard } from './SelectedCourseCard';

export const CourseEnrollment = ({ course }: { course: SchoolCourse }) => {
    const isClient = useIsClient();

    if (!isClient) return null;

    return <CourseEnrollmentContent key={course.uuid} course={course} />;
};

const CourseEnrollmentContent = ({ course }: { course: SchoolCourse }) => {
    const {
        selectedVariant,
        selectedVariantUuid,
        selectedServiceAddons,
        selectedTheoryMode,
        setStoredVariantUuid,
        setSelectedServiceAddons,
        setSelectedTheoryMode,
    } = useCourseCheckoutDraft(course);

    const {
        coursePrice: selectedBasePrice,
        practiceHours: selectedPracticeHours,
        selectedServiceAddons: selectedServiceAddonDetails,
        selectedTheoryOption,
        theoryHours: selectedTheoryHours,
        totalPrice,
    } = useCourseCheckoutSelection({
        course,
        selectedServiceAddons,
        selectedVariant,
        selectedTheoryMode,
    });

    const theoryOptionChoices = useMemo(
        () =>
            getCourseTheoryOptionChoices(
                course.theoryOptions,
                selectedTheoryHours,
            ),
        [course.theoryOptions, selectedTheoryHours],
    );

    const changeServiceAddonQuantity = (
        addonUuid: string,
        quantity: number,
    ) => {
        const addon = course.serviceAddons.find(
            (item) => item.uuid === addonUuid,
        );
        if (!addon) return;

        const normalizedQuantity =
            quantity > 0
                ? normalizeCourseServiceAddonQuantity(addon, quantity)
                : 0;

        setSelectedServiceAddons((current) => {
            const withoutCurrent = current.filter(
                (item) => item.uuid !== addonUuid,
            );
            if (normalizedQuantity === 0) return withoutCurrent;

            return [
                ...withoutCurrent,
                {
                    uuid: addonUuid,
                    quantity: normalizedQuantity,
                },
            ];
        });
    };

    const selectVariant = (uuid: string) => {
        const nextVariant = getSelectedCourseVariant(course, uuid);
        const nextTheoryHours = getCourseTheoryHours(course, nextVariant);

        setStoredVariantUuid(uuid);
        setSelectedTheoryMode(
            sanitizeCourseTheoryMode(
                course.theoryOptions,
                nextTheoryHours,
                selectedTheoryMode,
            ),
        );
    };

    const selectTheoryMode = (mode: CourseTheoryMode) => {
        setSelectedTheoryMode(
            sanitizeCourseTheoryMode(
                course.theoryOptions,
                selectedTheoryHours,
                mode,
            ),
        );
    };

    const checkoutHref = searchRoutes.courseCheckout.format({
        courseUuid: course.uuid,
    });

    // A full offer, or a school that cannot take money, stops here rather than at
    // the payment step: the backend refuses it anyway, and learning that after the
    // whole configuration is worse.
    const unavailableReason = getCoursePurchaseUnavailableReason(course);

    return (
        <div className="mx-auto w-full space-y-6 px-4">
            <CourseEnrollmentHeader
                courseName={course.name}
                schoolUuid={course.schoolUuid}
            />

            <SelectedCourseCard
                name={course.name}
                category={course.category}
                selectedVariant={selectedVariant}
                theoryHours={selectedTheoryHours}
                firstAidHours={course.firstAidHours}
                practiceHours={selectedPracticeHours}
                price={selectedBasePrice}
                seatsLeft={course.seatsLeft}
            />

            <CourseRequirementsCard requirements={course.requirements} />

            <CourseVariantsSection
                variants={course.variants}
                selectedVariantUuid={selectedVariantUuid}
                onSelectVariant={selectVariant}
            />

            <CourseTheoryOptionsSection
                options={theoryOptionChoices}
                selectedMode={selectedTheoryOption.mode}
                onSelectMode={selectTheoryMode}
            />

            <CourseServiceAddonsSection
                addons={course.serviceAddons}
                selectedAddons={selectedServiceAddons}
                onChangeAddonQuantity={changeServiceAddonQuantity}
            />

            <EnrollmentSummaryCard
                courseName={course.name}
                category={course.category}
                basePrice={selectedBasePrice}
                selectedVariant={selectedVariant}
                selectedServiceAddons={selectedServiceAddonDetails}
                selectedTheoryOption={selectedTheoryOption}
                totalPrice={totalPrice}
            />

            <EnrollmentCTA
                href={checkoutHref}
                disabled={Boolean(unavailableReason)}
                disabledReason={unavailableReason}
            />
        </div>
    );
};
