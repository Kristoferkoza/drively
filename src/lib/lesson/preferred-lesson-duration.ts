export type PreferredLessonDurationMinutes = 60 | 90 | 120;

export const preferredLessonDurationOptions = [
    { value: '60', label: '60 minut' },
    { value: '90', label: '90 minut' },
    { value: '120', label: '120 minut' },
] as const;

export const preferredLessonDurationValues = [60, 90, 120] as const;

const preferredLessonDurationValueSet = new Set<number>(
    preferredLessonDurationValues,
);

export const isPreferredLessonDurationMinutes = (
    value: number,
): value is PreferredLessonDurationMinutes =>
    preferredLessonDurationValueSet.has(value);

export const getPreferredLessonDurationLabel = (
    value: PreferredLessonDurationMinutes,
) => `${value} minut`;
