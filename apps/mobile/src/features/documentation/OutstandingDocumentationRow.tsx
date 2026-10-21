import { Badge, NavRow } from '@/components/ui';
import { formatDate } from '@/lib/date';

import type { OutstandingDocumentation } from './api';

// The badge appears only once a threshold has actually passed. An entry from an
// hour ago is not late, and marking it would teach the instructor to ignore the
// colour by the end of the first week.
const DUE_BADGE = {
    INSTRUCTOR_OVERDUE: { variant: 'warning' as const, label: 'Po terminie' },
    // The instructor signed; the late signature is the learner's.
    STUDENT_SIGNATURE: {
        variant: 'pending' as const,
        label: 'Czeka na kursanta',
    },
    MANAGER_ESCALATION: {
        variant: 'destructive' as const,
        label: 'Eskalacja do kierownika',
    },
};

export function OutstandingDocumentationRow({
    entry,
    onPress,
    first = false,
    last = false,
}: {
    entry: OutstandingDocumentation;
    onPress: () => void;
    /** The row paints its own surface and rules: no Group wraps a list. */
    first?: boolean;
    last?: boolean;
}) {
    const due = entry.due_level ? DUE_BADGE[entry.due_level] : null;
    const lessonDate = formatDate(entry.lesson_date);

    return (
        <NavRow
            label={entry.student_name}
            description={`${lessonDate} · ${entry.instructor_name}`}
            accessibilityLabel={`Dokumentacja: ${entry.student_name}, ${lessonDate}`}
            onPress={onPress}
            first={first}
            last={last}
            className="bg-card"
        >
            {due && <Badge variant={due.variant}>{due.label}</Badge>}
        </NavRow>
    );
}
