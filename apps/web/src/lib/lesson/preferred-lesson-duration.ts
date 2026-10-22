import { z } from 'zod';

const preferredLessonDurationValues = [60, 90, 120] as const;

export type PreferredLessonDurationMinutes =
    (typeof preferredLessonDurationValues)[number];

export const DEFAULT_PREFERRED_LESSON_DURATION_MINUTES: PreferredLessonDurationMinutes = 90;

export const preferredLessonDurationSchema = z.literal(
    preferredLessonDurationValues,
);

export const isPreferredLessonDurationMinutes = (
    value: unknown,
): value is PreferredLessonDurationMinutes =>
    preferredLessonDurationSchema.safeParse(value).success;

export const getPreferredLessonDurationLabel = (
    value: PreferredLessonDurationMinutes,
) => `${value} minut`;

export const preferredLessonDurationOptions = preferredLessonDurationValues.map(
    (value) => ({
        value: String(value),
        label: getPreferredLessonDurationLabel(value),
    }),
);

const optionValues = preferredLessonDurationOptions.map(({ value }) => value);

// A select submits the option text, so only that exact text passes, never "090" or "9e1".
export const preferredLessonDurationFieldSchema = z
    .string()
    .refine((value) => optionValues.includes(value));

/** "60, 90 albo 120 minut", for the refusal that names every allowed length. */
export const PREFERRED_LESSON_DURATION_CHOICES_LABEL = `${optionValues
    .slice(0, -1)
    .join(', ')} albo ${optionValues.at(-1)} minut`;
