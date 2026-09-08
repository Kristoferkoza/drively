import { type CalendarEvent, type CalendarLegendItem } from './api';

// The backend marks the noisy layers `defaultHidden`: free slots, the school's
// own availability and its blocked hours. On a phone they would be four fifths
// of the list, burying the two lessons somebody opened the screen for.
export function defaultVisibleTypes(
    legend: readonly CalendarLegendItem[],
): string[] {
    return legend
        .filter((item) => !item.defaultHidden)
        .map((item) => item.type);
}

// The context kind is `course` and its uuid is the enrollment's, which is what
// `/my-courses/{uuid}/` is addressed by. Checked against a live response: an
// instructor's own schedule and the school's spare hours carry `school` there,
// and following one of those would open somebody else's course.
export function getEventCourseUuid(event: CalendarEvent): string | null {
    if (event.sourceContextKind !== 'course') return null;
    return event.sourceContextUuid || null;
}
