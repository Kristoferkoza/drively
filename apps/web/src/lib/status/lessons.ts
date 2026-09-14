import type { BadgeVariant } from '@/components/ui/badge';

import type { WorkLessonStatus } from '@/lib/lesson/schemas';
import { safeGet } from '@/utils/safe-get';

import type { StatusPresentation } from './presentation';

interface LessonPresentation extends StatusPresentation {
    /** Also the neuter form: the compact badge labels the class, the full one the lesson. */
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
