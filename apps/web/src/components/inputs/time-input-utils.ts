import type { Ref } from 'react';

const MINUTES_IN_DAY = 24 * 60;
const MINUTES_IN_HOUR = 60;
const DEFAULT_MINUTE_STEP = 15;

const strictTimeRegex = /^(\d{1,2}):(\d{2})$/;
// What a person types: 9:15, 9.15, 915, 0915 or the hour alone.
const keyboardTimeRegexes = [
    /^(\d{1,2})[:.,](\d{2})$/,
    /^(\d{1,2})(\d{2})$/,
    /^(\d{1,2})$/,
];

export const setRef = <T>(ref: Ref<T> | undefined, node: T | null) => {
    if (!ref) return;

    if (typeof ref === 'function') {
        ref(node);
        return;
    }

    (ref as { current: T | null }).current = node;
};

export const getSafeMinuteStep = (minuteStep: number | undefined) => {
    if (!minuteStep || !Number.isFinite(minuteStep) || minuteStep <= 0) {
        return DEFAULT_MINUTE_STEP;
    }

    return Math.floor(minuteStep);
};

const isValidTimeParts = (hours: number, minutes: number) =>
    Number.isInteger(hours) &&
    Number.isInteger(minutes) &&
    hours >= 0 &&
    hours <= 23 &&
    minutes >= 0 &&
    minutes <= 59;

export const padTimePart = (value: number) => String(value).padStart(2, '0');

const formatTimeParts = (hours: number, minutes: number) =>
    `${padTimePart(hours)}:${padTimePart(minutes)}`;

const formatMinutesAsTime = (totalMinutes: number) => {
    const normalizedMinutes =
        ((totalMinutes % MINUTES_IN_DAY) + MINUTES_IN_DAY) % MINUTES_IN_DAY;
    const hours = Math.floor(normalizedMinutes / MINUTES_IN_HOUR);
    const minutes = normalizedMinutes % MINUTES_IN_HOUR;

    return formatTimeParts(hours, minutes);
};

export const parseTimeToMinutes = (value: string | undefined | null) => {
    if (!value) return null;

    const match = strictTimeRegex.exec(value.trim());
    if (!match) return null;

    const hours = Number(match[1]);
    const minutes = Number(match[2]);

    if (!isValidTimeParts(hours, minutes)) return null;

    return hours * MINUTES_IN_HOUR + minutes;
};

const parseTimeValue = (value: string | undefined | null) => {
    const minutes = parseTimeToMinutes(value);

    if (minutes === null) return null;

    return {
        hours: Math.floor(minutes / MINUTES_IN_HOUR),
        minutes: minutes % MINUTES_IN_HOUR,
        totalMinutes: minutes,
    };
};

const normalizeRawTime = (rawValue: string) =>
    rawValue.trim().replace(/\s/g, '');

export const parseKeyboardTime = (rawValue: string) => {
    const normalizedValue = normalizeRawTime(rawValue);

    if (!normalizedValue) return '';

    const match = keyboardTimeRegexes
        .map((regex) => regex.exec(normalizedValue))
        .find(Boolean);

    if (!match) return null;

    const hours = Number(match[1]);
    const minutes = match[2] ? Number(match[2]) : 0;

    if (!isValidTimeParts(hours, minutes)) return null;

    return formatTimeParts(hours, minutes);
};

/** Typing into the value the field showed on entry starts a new time instead of appending to it. */
export const getTypedTimeDraft = (untouched: string | null, raw: string) =>
    untouched && raw.length > untouched.length && raw.startsWith(untouched)
        ? raw.slice(untouched.length)
        : raw;

/** Said beside the field when what was typed is not a time, instead of reverting silently. */
export const describeUnreadTime = (typed: string, committed: string) => {
    const kept = formatTimeForDisplay(committed);

    return `Nie rozpoznaliśmy godziny „${typed.trim()}”. Wpisz np. 9:15 albo 0915.${kept ? ` Zostaje ${kept}.` : ''}`;
};

export const formatTimeForDisplay = (value: string | undefined | null) => {
    const parsedValue = parseTimeValue(value);

    if (!parsedValue) return '';

    return `${padTimePart(parsedValue.hours)}:${padTimePart(parsedValue.minutes)}`;
};

const getConstrainedMinutes = ({
    totalMinutes,
    minMinutes,
    maxMinutes,
}: {
    totalMinutes: number;
    minMinutes: number | null;
    maxMinutes: number | null;
}) => {
    if (minMinutes !== null || maxMinutes !== null) {
        const lowerBound = minMinutes ?? 0;
        const upperBound = maxMinutes ?? MINUTES_IN_DAY - 1;

        if (lowerBound <= upperBound) {
            return Math.min(Math.max(totalMinutes, lowerBound), upperBound);
        }
    }

    return ((totalMinutes % MINUTES_IN_DAY) + MINUTES_IN_DAY) % MINUTES_IN_DAY;
};

const getInitialTotalMinutes = ({
    value,
    minMinutes,
}: {
    value: string | undefined | null;
    minMinutes: number | null;
}) => parseTimeValue(value)?.totalMinutes ?? minMinutes ?? 0;

export const changeTimeByMinutes = ({
    value,
    deltaMinutes,
    minMinutes,
    maxMinutes,
}: {
    value: string | undefined | null;
    deltaMinutes: number;
    minMinutes: number | null;
    maxMinutes: number | null;
}) => {
    const currentMinutes = getInitialTotalMinutes({ value, minMinutes });

    return formatMinutesAsTime(
        getConstrainedMinutes({
            totalMinutes: currentMinutes + deltaMinutes,
            minMinutes,
            maxMinutes,
        }),
    );
};

export const setTimePart = ({
    value,
    part,
    nextPartValue,
    minMinutes,
    maxMinutes,
}: {
    value: string | undefined | null;
    part: 'hour' | 'minute';
    nextPartValue: number;
    minMinutes: number | null;
    maxMinutes: number | null;
}) => {
    const currentMinutes = getInitialTotalMinutes({ value, minMinutes });
    const currentHours = Math.floor(currentMinutes / MINUTES_IN_HOUR);
    const currentMinutePart = currentMinutes % MINUTES_IN_HOUR;
    const nextHours = part === 'hour' ? nextPartValue : currentHours;
    const nextMinutes = part === 'minute' ? nextPartValue : currentMinutePart;

    return formatMinutesAsTime(
        getConstrainedMinutes({
            totalMinutes: nextHours * MINUTES_IN_HOUR + nextMinutes,
            minMinutes,
            maxMinutes,
        }),
    );
};
