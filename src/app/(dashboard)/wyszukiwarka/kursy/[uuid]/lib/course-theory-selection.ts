import type { CourseTheoryMode } from '@/lib/course-theory-options';
import { formatMoney } from '@/lib/formatters/money';

import type { CourseTheoryOption } from './schemas';

const fallbackOnlineOption: CourseTheoryOption = {
    mode: 'ONLINE',
    name: 'Teoria zdalna',
    description: 'Teoria realizowana zdalnie.',
    priceDelta: 0,
    isDefault: true,
};

const fallbackNoneOption: CourseTheoryOption = {
    mode: 'NONE',
    name: 'Brak teorii',
    description: 'Ten wariant nie obejmuje zajęć teoretycznych.',
    priceDelta: 0,
    isDefault: true,
};

export const getAvailableCourseTheoryOptions = (
    theoryOptions: CourseTheoryOption[],
    theoryHours: number,
): CourseTheoryOption[] => {
    if (theoryHours <= 0) return [fallbackNoneOption];

    const options = theoryOptions.filter((option) => option.mode !== 'NONE');
    if (options.length > 0) return options;

    return [fallbackOnlineOption];
};

export const getDefaultCourseTheoryOption = (
    theoryOptions: CourseTheoryOption[],
    theoryHours: number,
): CourseTheoryOption => {
    const availableOptions = getAvailableCourseTheoryOptions(
        theoryOptions,
        theoryHours,
    );

    return (
        availableOptions.find((option) => option.isDefault) ??
        availableOptions[0] ??
        fallbackOnlineOption
    );
};

export const getSelectedCourseTheoryOption = (
    theoryOptions: CourseTheoryOption[],
    theoryHours: number,
    selectedMode: CourseTheoryMode | null,
): CourseTheoryOption => {
    const availableOptions = getAvailableCourseTheoryOptions(
        theoryOptions,
        theoryHours,
    );

    if (selectedMode) {
        const selectedOption = availableOptions.find(
            (option) => option.mode === selectedMode,
        );
        if (selectedOption) return selectedOption;
    }

    return getDefaultCourseTheoryOption(theoryOptions, theoryHours);
};

export const sanitizeCourseTheoryMode = (
    theoryOptions: CourseTheoryOption[],
    theoryHours: number,
    selectedMode: string | null,
): CourseTheoryMode => {
    const selectedOption = getSelectedCourseTheoryOption(
        theoryOptions,
        theoryHours,
        selectedMode as CourseTheoryMode | null,
    );

    return selectedOption.mode;
};

export const getCourseTheoryPriceDelta = (
    theoryOptions: CourseTheoryOption[],
    theoryHours: number,
    selectedMode: CourseTheoryMode | null,
): number =>
    getSelectedCourseTheoryOption(theoryOptions, theoryHours, selectedMode)
        .priceDelta;


export const formatCourseTheoryPriceDelta = (priceDelta: number): string => {
    if (priceDelta === 0) return 'w cenie kursu';
    if (priceDelta > 0) return `+${formatMoney(priceDelta)}`;
    return `-${formatMoney(Math.abs(priceDelta))}`;
};
