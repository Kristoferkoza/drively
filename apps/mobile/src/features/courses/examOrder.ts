import { type CourseExam } from './api';

// `1` puts the nearest date first, `-1` the most recent. An exam with no date
// sorts last either way: it is neither the next one nor the last one.
export function byScheduledAt(direction: 1 | -1) {
    return (a: CourseExam, b: CourseExam): number => {
        const left = instantOf(a);
        const right = instantOf(b);
        if (left === null || right === null) {
            return (left === null ? 1 : 0) - (right === null ? 1 : 0);
        }
        return (left - right) * direction;
    };
}

function instantOf(exam: CourseExam): number | null {
    if (!exam.scheduledAt) return null;
    const at = Date.parse(exam.scheduledAt);
    return Number.isNaN(at) ? null : at;
}
