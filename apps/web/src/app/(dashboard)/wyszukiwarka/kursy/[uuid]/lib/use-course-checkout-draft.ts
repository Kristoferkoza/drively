import { useEffect, useMemo, useState } from 'react';

import {
    hasCourseCheckoutDraft,
    readCourseCheckoutDraft,
    saveCourseCheckoutDraft,
} from './course-checkout-draft';
import {
    getDefaultCourseServiceAddonSelection,
    sanitizeCourseServiceAddonSelection,
} from './course-service-addon-selection';
import { sanitizeCourseTheoryMode } from './course-theory-selection';
import {
    getCourseTheoryHours,
    getSelectedCourseVariant,
} from './course-variant-selection';
import type { SchoolCourse } from './schemas';

const readInitialSelection = (course: SchoolCourse) => {
    const draft = readCourseCheckoutDraft(course.uuid);
    const variant = getSelectedCourseVariant(
        course,
        draft.selectedVariantUuid ?? '',
    );

    return {
        variantUuid: variant?.uuid ?? null,
        // Free add-ons start ticked only on a first visit; a saved draft is the
        // learner's own choice, unticked ones included.
        serviceAddons: hasCourseCheckoutDraft(course.uuid)
            ? sanitizeCourseServiceAddonSelection(
                  course.serviceAddons,
                  draft.selectedServiceAddons,
              )
            : getDefaultCourseServiceAddonSelection(course.serviceAddons),
        theoryMode: sanitizeCourseTheoryMode(
            course.theoryOptions,
            getCourseTheoryHours(course, variant),
            draft.selectedTheoryMode,
        ),
    };
};

// The course page and its checkout read one selection: restored from the saved
// draft, sanitized against the current offer, and saved back on every change.
export const useCourseCheckoutDraft = (course: SchoolCourse) => {
    const [initial] = useState(() => readInitialSelection(course));
    const [storedVariantUuid, setStoredVariantUuid] = useState(
        initial.variantUuid,
    );
    const [selectedServiceAddons, setSelectedServiceAddons] = useState(
        initial.serviceAddons,
    );
    const [selectedTheoryMode, setSelectedTheoryMode] = useState(
        initial.theoryMode,
    );

    const selectedVariant = useMemo(
        () => getSelectedCourseVariant(course, storedVariantUuid ?? ''),
        [course, storedVariantUuid],
    );
    const selectedVariantUuid = selectedVariant?.uuid ?? null;

    useEffect(() => {
        saveCourseCheckoutDraft(course.uuid, {
            selectedVariantUuid,
            selectedServiceAddons,
            selectedTheoryMode,
        });
    }, [
        course.uuid,
        selectedServiceAddons,
        selectedTheoryMode,
        selectedVariantUuid,
    ]);

    return {
        selectedVariant,
        selectedVariantUuid,
        selectedServiceAddons,
        selectedTheoryMode,
        setStoredVariantUuid,
        setSelectedServiceAddons,
        setSelectedTheoryMode,
    };
};
