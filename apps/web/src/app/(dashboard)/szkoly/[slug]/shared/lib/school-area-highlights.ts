import { formatPersonWithRole } from '@/lib/formatters/name';
import { formatDaysPl } from '@/utils/pluralize-pl';

import type { SchoolDashboardData } from '../../lib/schemas/dashboard';
import { getOperationCount } from './school-area-metrics';
import type { SchoolAreaDefinition } from './school-area-navigation';

interface SchoolAreaTask {
    id: string;
    title: string;
    detail: string;
}

interface SchoolAreaTrendPoint {
    label: string;
    fullLabel: string;
    value: number;
}

// A highlight is also what makes a tile wide: the grid asks the card whether it
// has one instead of hardcoding which module is big. A membership that cannot
// reach a module gets no card, and dense grid flow closes the hole.
export type SchoolAreaHighlight =
    | { kind: 'tasks'; tasks: SchoolAreaTask[]; moreCount: number }
    | { kind: 'trend'; points: SchoolAreaTrendPoint[] };

// Four rows fill the width of a wide tile without turning the hub into the
// module's own list; the rest is counted, not enumerated.
const TASK_PREVIEW_LIMIT = 4;

const dayLabel = (days: number) => {
    if (days === 0) return 'dziś';
    return formatDaysPl(days);
};

// Deadlines first: a proposal that expires makes the decision for the school if
// nobody answers, while a waiting student stays waiting.
const getOperationTasks = (
    dashboard: SchoolDashboardData,
): SchoolAreaTask[] => [
    ...dashboard.pendingInstructorProposals.map((proposal) => ({
        id: `proposal-${proposal.uuid}`,
        title: proposal.studentName,
        detail: `Propozycja instruktora wygasa za ${dayLabel(proposal.daysUntilExpires)}, ${formatPersonWithRole('nowy instruktor', proposal.proposedInstructorName)}`,
    })),
    ...dashboard.studentsWaitingForInstructor.map((student) => ({
        id: `waiting-${student.uuid}`,
        title: student.fullName,
        detail: `Czeka ${dayLabel(student.waitingDays)} na instruktora`,
    })),
    ...dashboard.studentsWithoutFirstLesson.map((student) => ({
        id: `first-lesson-${student.uuid}`,
        title: student.fullName,
        detail: `Bez pierwszej jazdy od ${dayLabel(student.daysSinceInstructorAssigned)}, ${formatPersonWithRole('instruktor', student.assignedInstructorName)}`,
    })),
];

export const getAreaHighlight = (
    areaKey: SchoolAreaDefinition['key'],
    dashboard: SchoolDashboardData,
): SchoolAreaHighlight | null => {
    if (areaKey === 'operations') {
        const tasks = getOperationTasks(dashboard);
        if (tasks.length === 0) return null;

        return {
            kind: 'tasks',
            tasks: tasks.slice(0, TASK_PREVIEW_LIMIT),
            // The counts are the true sizes; the preview arrays are capped at
            // six by the backend, so the remainder is derived from the KPI.
            moreCount: Math.max(
                getOperationCount(dashboard) - TASK_PREVIEW_LIMIT,
                0,
            ),
        };
    }

    if (areaKey === 'finances') {
        // A year of flat zeros is not a trend, it is a new school. The tile
        // stays narrow until there is a shape to read.
        if (dashboard.finances.every((month) => month.revenue === 0)) {
            return null;
        }

        return {
            kind: 'trend',
            points: dashboard.finances.map((month) => ({
                label: month.month,
                fullLabel: month.fullMonth,
                value: month.revenue,
            })),
        };
    }

    return null;
};
