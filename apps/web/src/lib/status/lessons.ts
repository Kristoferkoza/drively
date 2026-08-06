import type { BadgeVariant } from '@/components/ui/badge';

import type { WorkLessonStatus } from '@/lib/lesson/schemas';
import { safeGet } from '@/utils/safeGet';

import type { StatusPresentation } from './presentation';

interface LessonPresentation extends StatusPresentation {
    /**
     * Shorter wording for a badge sitting inside a dense row. It is also the
     * neuter form, because the compact badge labels "zajęcia" while the full
     * one labels "lekcja".
     */
    compactLabel: string;
}

const LESSON_STATUS: Record<WorkLessonStatus, LessonPresentation> = {
    proposed: {
        label: 'Oczekuje na potwierdzenie',
        compactLabel: 'Do potwierdzenia',
        variant: 'warning',
    },
    scheduled: {
        label: 'Zaplanowana',
        compactLabel: 'Zaplanowane',
        variant: 'pending',
    },
    completed: {
        label: 'Zakończona',
        compactLabel: 'Zakończone',
        variant: 'success',
    },
    cancelled: {
        label: 'Odwołana',
        compactLabel: 'Odwołane',
        variant: 'destructive',
    },
    expired: {
        label: 'Wygasła',
        compactLabel: 'Wygasłe',
        variant: 'secondary',
    },
    no_show: {
        label: 'Nieobecność',
        compactLabel: 'Nieobecność',
        variant: 'destructive',
    },
};

export const getLessonStatusLabel = (status: WorkLessonStatus): string =>
    safeGet(LESSON_STATUS, status)?.label ?? status;

export const getCompactLessonStatusLabel = (status: WorkLessonStatus): string =>
    safeGet(LESSON_STATUS, status)?.compactLabel ?? status;

export const getLessonStatusVariant = (
    status: WorkLessonStatus,
): BadgeVariant => safeGet(LESSON_STATUS, status)?.variant ?? 'secondary';
