'use client';

import { useEffect, useMemo, useState } from 'react';

import { getLicenseEligibilityUnavailableReason } from '@/lib/category';
import { searchRoutes } from '@/lib/routes';

import {
    readCourseCheckoutDraft,
    saveCourseCheckoutDraft,
} from '../lib/course-checkout-draft';
import {
    getSelectedCourseExtraDetails,
    normalizeCourseExtraQuantity,
    sanitizeCourseExtraSelection,
    type SelectedCourseExtra,
} from '../lib/course-extra-selection';
import {
    getSelectedCourseServiceAddonDetails,
    normalizeCourseServiceAddonQuantity,
    sanitizeCourseServiceAddonSelection,
    type SelectedCourseServiceAddon,
} from '../lib/course-service-addon-selection';
import {
    getCoursePracticeHours,
    getCoursePrice,
    getCourseTheoryHours,
    getSelectedCourseVariant,
} from '../lib/course-variant-selection';
import type { Instructor, SchoolCourse } from '../lib/schemas';
import { CourseEnrollmentHeader } from './CourseEnrollmentHeader';
import { CourseExtrasSection } from './CourseExtrasSection';
import { CourseRequirementsCard } from './CourseRequirementsCard';
import { CourseServiceAddonsSection } from './CourseServiceAddonsSection';
import { CourseVariantsSection } from './CourseVariantsSection';
import { EnrollmentCTA } from './EnrollmentCTA';
import { EnrollmentSummaryCard } from './EnrollmentSummaryCard';
import { InstructorSection } from './InstructorSection';
import { SelectedCourseCard } from './SelectedCourseCard';

export const CourseEnrollment = ({ course }: { course: SchoolCourse }) => {
    const [selectedInstructorUuid, setSelectedInstructorUuid] = useState<
        string | null
    >(null);
    const [storedSelectedVariantUuid, setStoredSelectedVariantUuid] = useState<
        string | null
    >(null);
    const [selectedExtras, setSelectedExtras] = useState<SelectedCourseExtra[]>(
        [],
    );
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
        setSelectedExtras(
            sanitizeCourseExtraSelection(
                course.courseExtras,
                draft.selectedExtras,
            ),
        );
        setSelectedServiceAddons(
            sanitizeCourseServiceAddonSelection(
                course.serviceAddons,
                draft.selectedServiceAddons,
            ),
        );
        setIsDraftHydrated(true);
    }, [course]);

    useEffect(() => {
        if (!isDraftHydrated) return;

        saveCourseCheckoutDraft(course.uuid, {
            selectedInstructorUuid,
            selectedVariantUuid,
            selectedExtras,
            selectedServiceAddons,
        });
    }, [
        course.uuid,
        isDraftHydrated,
        selectedExtras,
        selectedInstructorUuid,
        selectedServiceAddons,
        selectedVariantUuid,
    ]);

    const selectedBasePrice = getCoursePrice(course, selectedVariant);
    const selectedTheoryHours = getCourseTheoryHours(course, selectedVariant);
    const selectedPracticeHours = getCoursePracticeHours(
        course,
        selectedVariant,
    );

    const selectedExtraDetails = useMemo(
        () =>
            getSelectedCourseExtraDetails(course.courseExtras, selectedExtras),
        [course.courseExtras, selectedExtras],
    );

    const selectedServiceAddonDetails = useMemo(
        () =>
            getSelectedCourseServiceAddonDetails(
                course.serviceAddons,
                selectedServiceAddons,
            ),
        [course.serviceAddons, selectedServiceAddons],
    );

    const availableInstructors = useMemo(() => {
        return course.instructors.filter((i) =>
            i.categories.includes(course.category),
        );
    }, [course.instructors, course.category]);

    const totalPrice = useMemo(() => {
        const extrasTotal = selectedExtraDetails.reduce(
            (sum, selectedExtra) => sum + selectedExtra.totalPrice,
            0,
        );
        const serviceAddonsTotal = selectedServiceAddonDetails.reduce(
            (sum, selectedAddon) => sum + selectedAddon.totalPrice,
            0,
        );

        return selectedBasePrice + extrasTotal + serviceAddonsTotal;
    }, [selectedBasePrice, selectedExtraDetails, selectedServiceAddonDetails]);

    const changeExtraQuantity = (extraUuid: string, quantity: number) => {
        const extra = course.courseExtras.find(
            (item) => item.uuid === extraUuid,
        );
        if (!extra) return;

        const normalizedQuantity =
            quantity > 0 ? normalizeCourseExtraQuantity(extra, quantity) : 0;

        setSelectedExtras((current) => {
            const withoutCurrent = current.filter(
                (item) => item.uuid !== extraUuid,
            );
            if (normalizedQuantity === 0) return withoutCurrent;

            return [
                ...withoutCurrent,
                {
                    uuid: extraUuid,
                    quantity: normalizedQuantity,
                },
            ];
        });
    };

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

    const selectInstructor = (uuid: string | null) => {
        setSelectedInstructorUuid(uuid);
    };

    const selectVariant = (uuid: string) => {
        setStoredSelectedVariantUuid(uuid);
    };

    const checkoutHref = searchRoutes.courseCheckout.format({
        courseUuid: course.uuid,
    });

    const unavailableReason = course.requirements.canStartCourse
        ? null
        : getLicenseEligibilityUnavailableReason(course.requirements);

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
                practiceHours={selectedPracticeHours}
                price={selectedBasePrice}
            />

            <CourseRequirementsCard requirements={course.requirements} />

            <CourseVariantsSection
                variants={course.variants}
                selectedVariantUuid={selectedVariantUuid}
                onSelectVariant={selectVariant}
            />

            <CourseServiceAddonsSection
                addons={course.serviceAddons}
                selectedAddons={selectedServiceAddons}
                onChangeAddonQuantity={changeServiceAddonQuantity}
            />

            <CourseExtrasSection
                extras={course.courseExtras}
                selectedExtras={selectedExtras}
                onChangeExtraQuantity={changeExtraQuantity}
            />

            <InstructorSection
                category={course.category}
                instructors={availableInstructors as Instructor[]}
                selectedInstructorUuid={selectedInstructorUuid}
                onSelectInstructor={selectInstructor}
            />

            <EnrollmentSummaryCard
                courseName={course.name}
                category={course.category}
                basePrice={selectedBasePrice}
                selectedVariant={selectedVariant}
                selectedExtras={selectedExtraDetails}
                selectedServiceAddons={selectedServiceAddonDetails}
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
