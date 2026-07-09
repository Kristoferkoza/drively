import {
    getCourseTheoryModeLabel,
    type CourseTheoryMode,
} from '@/lib/course-theory-options';
import { formatMoney } from '@/lib/formatters/money';

import type { CourseTheoryOption } from './schemas';

const noTheoryInVariantReason =
    'Wybrany wariant kursu nie obejmuje zajęć teoretycznych.';
const mandatoryTheoryReason =
    'Wybrany wariant kursu zawiera obowiązkowe godziny teorii.';
const unsupportedTheoryModeReason =
    'Ta szkoła nie oferuje tej formy realizacji zajęć teoretycznych.';

const getFallbackTheoryDescription = (mode: CourseTheoryMode): string => {
    switch (mode) {
        case 'ONLINE':
            return 'Teoria realizowana zdalnie.';
        case 'ON_SITE':
            return 'Teoria realizowana stacjonarnie w szkole.';
        case 'NONE':
            return 'Ten wariant nie obejmuje zajęć teoretycznych.';
    }
};

const courseTheoryModeDisplayOrder: CourseTheoryMode[] = [
    'ON_SITE',
    'ONLINE',
    'NONE',
];

const createFallbackTheoryOption = (
    mode: CourseTheoryMode,
    isDefault = false,
): CourseTheoryOption => ({
    mode,
    name: getCourseTheoryModeLabel(mode),
    description: getFallbackTheoryDescription(mode),
    priceDelta: 0,
    isDefault,
});

const fallbackOnlineOption = createFallbackTheoryOption('ONLINE', true);
const fallbackNoneOption = createFallbackTheoryOption('NONE', true);

export type CourseTheoryOptionChoice = CourseTheoryOption & {
    isAvailable: boolean;
    unavailableReason: string | null;
};

const toCourseTheoryOption = (
    option: CourseTheoryOptionChoice,
): CourseTheoryOption => ({
    ...(option.uuid ? { uuid: option.uuid } : {}),
    mode: option.mode,
    name: option.name,
    description: option.description,
    priceDelta: option.priceDelta,
    isDefault: option.isDefault,
});

const sortCourseTheoryOptionChoices = (
    choices: CourseTheoryOptionChoice[],
): CourseTheoryOptionChoice[] =>
    [...choices].sort((left, right) => {
        if (left.isAvailable !== right.isAvailable) {
            return left.isAvailable ? -1 : 1;
        }

        return (
            courseTheoryModeDisplayOrder.indexOf(left.mode) -
            courseTheoryModeDisplayOrder.indexOf(right.mode)
        );
    });

export const getCourseTheoryOptionChoices = (
    theoryOptions: CourseTheoryOption[],
    theoryHours: number,
): CourseTheoryOptionChoice[] => {
    const hasConfiguredTheoryOption = theoryOptions.some(
        (option) => option.mode !== 'NONE',
    );

    return sortCourseTheoryOptionChoices(
        courseTheoryModeDisplayOrder.map((mode) => {
            const configuredOption = theoryOptions.find(
                (option) => option.mode === mode,
            );
            const option = configuredOption ?? createFallbackTheoryOption(mode);

            if (theoryHours <= 0) {
                const isAvailable = mode === 'NONE';

                return {
                    ...option,
                    isDefault: configuredOption?.isDefault ?? isAvailable,
                    isAvailable,
                    unavailableReason: isAvailable
                        ? null
                        : noTheoryInVariantReason,
                };
            }

            if (mode === 'NONE') {
                return {
                    ...option,
                    isAvailable: false,
                    unavailableReason: mandatoryTheoryReason,
                };
            }

            if (configuredOption) {
                return {
                    ...configuredOption,
                    isAvailable: true,
                    unavailableReason: null,
                };
            }

            const isLegacyFallbackOnlineOption =
                mode === 'ONLINE' && !hasConfiguredTheoryOption;

            return {
                ...option,
                isDefault: isLegacyFallbackOnlineOption,
                isAvailable: isLegacyFallbackOnlineOption,
                unavailableReason: isLegacyFallbackOnlineOption
                    ? null
                    : unsupportedTheoryModeReason,
            };
        }),
    );
};

export const getAvailableCourseTheoryOptions = (
    theoryOptions: CourseTheoryOption[],
    theoryHours: number,
): CourseTheoryOption[] => {
    const availableOptions = getCourseTheoryOptionChoices(
        theoryOptions,
        theoryHours,
    )
        .filter((option) => option.isAvailable)
        .map(toCourseTheoryOption);

    if (availableOptions.length > 0) return availableOptions;
    if (theoryHours <= 0) return [fallbackNoneOption];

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
