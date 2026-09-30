'use client';

import { useEffect, useMemo, useState } from 'react';

import type { SchoolAvailability } from '@/lib/availability';
import { getSchoolHoursWarning } from '@/lib/availability';

import { getSchoolHoursAction } from './actions/slots';

interface LessonSlot {
    date: string;
    startTime: string;
    durationMinutes: number;
}

// Advisory only: planning and dragging a lesson both flag a slot outside the school's
// hours without blocking it, and a failed fetch simply shows no warning.
export const useSchoolHoursWarning = (
    schoolSlug: string,
    slot: LessonSlot | null,
) => {
    const [schoolHours, setSchoolHours] = useState<SchoolAvailability | null>(
        null,
    );

    useEffect(() => {
        let active = true;
        getSchoolHoursAction(schoolSlug)
            .then((hours) => {
                if (active) setSchoolHours(hours);
            })
            .catch(() => undefined);
        return () => {
            active = false;
        };
    }, [schoolSlug]);

    const date = slot?.date;
    const startTime = slot?.startTime;
    const durationMinutes = slot?.durationMinutes;

    return useMemo(() => {
        if (
            !schoolHours ||
            date === undefined ||
            startTime === undefined ||
            durationMinutes === undefined
        ) {
            return null;
        }
        return getSchoolHoursWarning({
            weekly: schoolHours.schoolAvailability,
            exceptions: schoolHours.schoolDateExceptions,
            date,
            startTime,
            durationMinutes,
        });
    }, [schoolHours, date, startTime, durationMinutes]);
};
