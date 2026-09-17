import { History } from 'lucide-react';

import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';

import type { StudentInstructorAssignmentHistory } from '../lib/schemas';

const instructorAssignmentHistoryActionLabels = {
    ASSIGNED: 'Przypisano',
    CHANGED: 'Zmieniono',
    PREFERENCE_OVERRIDE: 'Wbrew wyborowi',
    UNASSIGNED: 'Usunięto',
    NOTE_UPDATED: 'Notatka',
    PROPOSAL_SENT: 'Propozycja',
    PROPOSAL_CANCELLED: 'Anulowano',
    PROPOSAL_ACCEPTED: 'Akceptacja',
    PROPOSAL_DECLINED: 'Odrzucenie',
    PROPOSAL_EXPIRED: 'Wygasła',
} as const satisfies Record<
    StudentInstructorAssignmentHistory['action'],
    string
>;

interface StudentInstructorHistoryListProps {
    history: StudentInstructorAssignmentHistory[];
}

const getInstructorName = (name: string): string => name || 'brak instruktora';

const getHistoryTitle = ({
    action,
    previousInstructorName,
    assignedInstructorName,
}: StudentInstructorAssignmentHistory): string => {
    switch (action) {
        case 'ASSIGNED':
            return `Przypisano: ${getInstructorName(assignedInstructorName)}`;
        case 'CHANGED':
            return `${getInstructorName(previousInstructorName)} → ${getInstructorName(
                assignedInstructorName,
            )}`;
        case 'PREFERENCE_OVERRIDE':
            return `Wbrew wyborowi kursanta: ${getInstructorName(
                assignedInstructorName,
            )}`;
        case 'UNASSIGNED':
            return `Usunięto: ${getInstructorName(previousInstructorName)}`;
        case 'NOTE_UPDATED':
            return 'Zaktualizowano notatkę przypisania';
        case 'PROPOSAL_SENT':
            return `Zaproponowano: ${getInstructorName(assignedInstructorName)}`;
        case 'PROPOSAL_CANCELLED':
            return `Anulowano propozycję: ${getInstructorName(assignedInstructorName)}`;
        case 'PROPOSAL_ACCEPTED':
            return `Zaakceptowano propozycję: ${getInstructorName(assignedInstructorName)}`;
        case 'PROPOSAL_DECLINED':
            return `Odrzucono propozycję: ${getInstructorName(assignedInstructorName)}`;
        case 'PROPOSAL_EXPIRED':
            return `Wygasła propozycja: ${getInstructorName(assignedInstructorName)}`;
        default: {
            const _exhaustive: never = action;
            return _exhaustive;
        }
    }
};

export const StudentInstructorHistoryList = ({
    history,
}: StudentInstructorHistoryListProps) => {
    if (history.length === 0) return null;

    return (
        <div className="space-y-3 border-t pt-4">
            <div className="flex items-center gap-2 text-sm font-bold">
                <History className="size-4" aria-hidden="true" />
                Historia przypisań
            </div>
            <div className="space-y-2">
                {history.map((entry) => (
                    <div
                        key={entry.uuid}
                        className="bg-muted/40 rounded-none border p-3 text-sm"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-bold">
                                {getHistoryTitle(entry)}
                            </p>
                            <Badge variant="secondary" showIcon={false}>
                                {
                                    instructorAssignmentHistoryActionLabels[
                                        entry.action
                                    ]
                                }
                            </Badge>
                        </div>
                        <p className="text-muted-foreground mt-1">
                            <DateTime
                                date={entry.createdAt}
                                format="datetime"
                            />
                            {entry.changedByName && (
                                <span> · {entry.changedByName}</span>
                            )}
                        </p>
                        {entry.note && <p className="mt-2">{entry.note}</p>}
                    </div>
                ))}
            </div>
        </div>
    );
};
