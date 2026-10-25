import { type BadgeVariant } from '@/components/ui';

// Lesson status presentation, mirroring the web panel so the same lesson reads the
// same on both clients. The argument is the raw backend status string rather than a
// union: an unknown status degrades to a neutral badge instead of crashing.

type LessonStatusBadge = {
    label: string;
    variant: BadgeVariant;
};

const STATUS_BADGES: Record<string, LessonStatusBadge> = {
    proposed: { label: 'Oczekuje na potwierdzenie', variant: 'warning' },
    scheduled: { label: 'Zaplanowana', variant: 'pending' },
    completed: { label: 'Zakończona', variant: 'success' },
    cancelled: { label: 'Odwołana', variant: 'destructive' },
    expired: { label: 'Wygasła', variant: 'default' },
    no_show: { label: 'Nieobecność', variant: 'destructive' },
};

export function getLessonStatusBadge(status: string): LessonStatusBadge {
    return (
        STATUS_BADGES[status] ?? {
            label: status,
            variant: 'default',
        }
    );
}
