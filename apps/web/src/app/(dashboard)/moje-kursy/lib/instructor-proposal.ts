import { safeGet } from '@/utils/safe-get';

import type { InstructorAssignmentProposal } from './schemas';

type ProposalReason = InstructorAssignmentProposal['reason'];

interface ProposalLead {
    text: string;
    /** Which earlier instructor the sentence already names, so the card does not repeat them. */
    names: 'assigned' | 'preferred' | null;
}

// The reason describes the instructor the learner has now, never the one
// proposed, so it opens the sentence that leads to the new name.
const REASON_CLAUSE: Record<ProposalReason, ((who: string) => string) | null> =
    {
        NO_AVAILABILITY: (who) => `${who} nie ma wolnych terminów`,
        VACATION: (who) => `${who} ma urlop albo nie może teraz prowadzić jazd`,
        LONG_WAIT: (who) => `${who} ma długą kolejkę oczekujących`,
        ORGANIZATION_CHANGE: null,
        OTHER: null,
    };

// Used when there is no earlier instructor to name, or the reason is not about one.
const PLAIN_LEAD: Record<ProposalReason, string> = {
    NO_AVAILABILITY:
        'Brakuje wolnych terminów, dlatego szkoła proponuje instruktora:',
    VACATION: 'Na czas urlopu lub nieobecności szkoła proponuje instruktora:',
    LONG_WAIT: 'Żeby skrócić oczekiwanie, szkoła proponuje instruktora:',
    ORGANIZATION_CHANGE:
        'Szkoła zmienia organizację jazd, dlatego proponuje instruktora:',
    OTHER: 'Szkoła proponuje instruktora:',
};

export const getInstructorProposalLead = (
    proposal: Pick<
        InstructorAssignmentProposal,
        | 'reason'
        | 'previousAssignedInstructorName'
        | 'previousPreferredInstructorName'
    >,
): ProposalLead => {
    const clause = safeGet(REASON_CLAUSE, proposal.reason);
    const assigned = proposal.previousAssignedInstructorName;
    const preferred = proposal.previousPreferredInstructorName;

    if (clause && assigned)
        return {
            text: `${clause(`Obecny instruktor, ${assigned},`)}, dlatego szkoła proponuje:`,
            names: 'assigned',
        };
    if (clause && preferred)
        return {
            text: `${clause(`Instruktor wskazany przy zapisie, ${preferred},`)}, dlatego szkoła proponuje:`,
            names: 'preferred',
        };
    return {
        text:
            safeGet(PLAIN_LEAD, proposal.reason) ??
            'Szkoła proponuje instruktora:',
        names: null,
    };
};
