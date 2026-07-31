'use client';

import { useEffect, useMemo, useState } from 'react';

import { useIsClient } from '@/hooks/use-is-client';
import { getLicenseEligibilityUnavailableReason } from '@/lib/category';
import type { CourseTheoryMode } from '@/lib/course-theory-options';
import { searchRoutes } from '@/lib/routes';

import {
    hasCourseCheckoutDraft,
    readCourseCheckoutDraft,
    saveCourseCheckoutDraft,
} from '../lib/course-checkout-draft';
import {
    getDefaultCourseServiceAddonSelection,
    getSelectedCourseServiceAddonDetails,
    normalizeCourseServiceAddonQuantity,
    sanitizeCourseServiceAddonSelection,
    type SelectedCourseServiceAddon,
} from '../lib/course-service-addon-selection';
import {
    getCourseTheoryOptionChoices,
    getSelectedCourseTheoryOption,
    sanitizeCourseTheoryMode,
} from '../lib/course-theory-selection';
import {
    getCoursePracticeHours,
    getCoursePrice,
    getCourseTheoryHours,
    getSelectedCourseVariant,
} from '../lib/course-variant-selection';
import type { SchoolCourse } from '../lib/schemas';
import { CourseEnrollmentHeader } from './CourseEnrollmentHeader';
import { CourseRequirementsCard } from './CourseRequirementsCard';
import { CourseServiceAddonsSection } from './CourseServiceAddonsSection';
import { CourseTheoryOptionsSection } from './CourseTheoryOptionsSection';
import { CourseVariantsSection } from './CourseVariantsSection';
import { EnrollmentCTA } from './EnrollmentCTA';
import { EnrollmentSummaryCard } from './EnrollmentSummaryCard';
import { InstructorSection } from './InstructorSection';
import { SelectedCourseCard } from './SelectedCourseCard';

interface CourseEnrollmentSelectionState {
    selectedInstructorUuid: string | null;
    storedSelectedVariantUuid: string | null;
    selectedServiceAddons: SelectedCourseServiceAddon[];
    selectedTheoryMode: CourseTheoryMode | null;
}

const getInitialCourseEnrollmentSelection = (
    course: SchoolCourse,
): CourseEnrollmentSelectionState => {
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

export const CourseEnrollment = ({ course }: { course: SchoolCourse }) => {
    const isClient = useIsClient();

    if (!isClient) return null;

    return <CourseEnrollmentContent key={course.uuid} course={course} />;
};

const CourseEnrollmentContent = ({ course }: { course: SchoolCourse }) => {
    const initialSelection = getInitialCourseEnrollmentSelection(course);
    const [selectedInstructorUuid, setSelectedInstructorUuid] = useState(
        initialSelection.selectedInstructorUuid,
    );
    const [storedSelectedVariantUuid, setStoredSelectedVariantUuid] = useState(
        initialSelection.storedSelectedVariantUuid,
    );
    const [selectedServiceAddons, setSelectedServiceAddons] = useState(
        initialSelection.selectedServiceAddons,
    );
    const [selectedTheoryMode, setSelectedTheoryMode] = useState(
        initialSelection.selectedTheoryMode,
    );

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

    const selectedBasePrice = getCoursePrice(course, selectedVariant);
    const selectedTheoryHours = getCourseTheoryHours(course, selectedVariant);
    const selectedPracticeHours = getCoursePracticeHours(
        course,
        selectedVariant,
    );

    const theoryOptionChoices = useMemo(
        () =>
            getCourseTheoryOptionChoices(
                course.theoryOptions,
                selectedTheoryHours,
            ),
        [course.theoryOptions, selectedTheoryHours],
    );

    const selectedTheoryOption = useMemo(
        () =>
            getSelectedCourseTheoryOption(
                course.theoryOptions,
                selectedTheoryHours,
                selectedTheoryMode,
            ),
        [course.theoryOptions, selectedTheoryHours, selectedTheoryMode],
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
        const serviceAddonsTotal = selectedServiceAddonDetails.reduce(
            (sum, selectedAddon) => sum + selectedAddon.totalPrice,
            0,
        );

        return (
            selectedBasePrice +
            selectedTheoryOption.priceDelta +
            serviceAddonsTotal
        );
    }, [selectedBasePrice, selectedServiceAddonDetails, selectedTheoryOption]);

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
        const nextVariant = getSelectedCourseVariant(course, uuid);
        const nextTheoryHours = getCourseTheoryHours(course, nextVariant);

        setStoredSelectedVariantUuid(uuid);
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

    // A full offer stops the checkout here rather than at the payment step
    // (L26-MKT-04): the backend refuses it anyway, and finding that out after
    // filling in the whole configuration is a worse way to learn it.
    const unavailableReason =
        course.seatsLeft === 0
            ? 'Brak wolnych miejsc w tej ofercie. Zapytaj szkołę o najbliższy termin.'
            : course.requirements.canStartCourse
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

            <InstructorSection
                category={course.category}
                instructors={availableInstructors}
                selectedInstructorUuid={selectedInstructorUuid}
                onSelectInstructor={selectInstructor}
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
