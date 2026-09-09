// Lesson status presentation, mirroring the web panel so the same lesson reads the
// same on both clients. The argument is the raw backend status string rather than a
// union: an unknown status degrades to a neutral badge instead of crashing.

type LessonStatusBadge = {
    label: string;
    variant: 'success' | 'warning' | 'destructive' | 'pending' | 'secondary';
};

const STATUS_BADGES: Record<string, LessonStatusBadge> = {
    proposed: { label: 'Oczekuje na potwierdzenie', variant: 'warning' },
    scheduled: { label: 'Zaplanowana', variant: 'pending' },
    completed: { label: 'Zakończona', variant: 'success' },
    cancelled: { label: 'Odwołana', variant: 'destructive' },
    expired: { label: 'Wygasła', variant: 'secondary' },
    no_show: { label: 'Nieobecność', variant: 'destructive' },
};

export function getLessonStatusBadge(status: string): LessonStatusBadge {
    return (
        STATUS_BADGES[status] ?? {
            label: status,
            variant: 'secondary',
        }
    );
}

// 'HH:MM:SS' -> 'HH:MM'. The backend sends seconds; no lesson is scheduled to
// one, so showing them is noise on a narrow screen.
export function formatLessonTime(time: string): string {
    return time.slice(0, 5);
}

// The bare amount. Polish uses a decimal comma, and a trailing zero reads like a
// measurement, not a lesson length. Used where the unit is already named nearby.
export function formatPracticeAmount(units: number): string {
    const rounded = Math.round(units * 10) / 10;
    return String(rounded).replace('.', ',');
}

// Practice units are hours with a half-hour step ("2" -> "2 h", "1.5" -> "1,5 h").
export function formatPracticeUnits(units: number): string {
    return `${formatPracticeAmount(units)} h`;
}
