import { MessageSquare } from 'lucide-react';

import { DateTime } from '@/components/time/DateTime';
import { Badge, type BadgeVariant } from '@/components/ui/badge';

import type { StudentInstructorAssignmentProposal } from '../lib/schemas';
import { StudentInstructorProposalCancelForm } from './StudentInstructorProposalCancelForm';

interface StudentInstructorProposalListProps {
    schoolSlug: string;
    courseUuid: string;
    proposals: StudentInstructorAssignmentProposal[];
    canManageInstructor?: boolean;
}

const proposalStatusLabels = {
    PENDING: 'Oczekuje',
    ACCEPTED: 'Zaakceptowana',
    DECLINED: 'Odrzucona',
    EXPIRED: 'Wygasła',
    CANCELLED: 'Anulowana',
} as const satisfies Record<
    StudentInstructorAssignmentProposal['status'],
    string
>;

const proposalStatusVariants = {
    PENDING: 'pending',
    ACCEPTED: 'success',
    DECLINED: 'destructive',
    EXPIRED: 'secondary',
    CANCELLED: 'secondary',
} as const satisfies Record<
    StudentInstructorAssignmentProposal['status'],
    BadgeVariant
>;

/** Where "Sprawdź propozycję" on the risks card lands. */
export const STUDENT_INSTRUCTOR_PROPOSALS_ANCHOR = 'propozycja-instruktora';

export const StudentInstructorProposalList = ({
    schoolSlug,
    courseUuid,
    proposals,
    canManageInstructor = false,
}: StudentInstructorProposalListProps) => {
    if (proposals.length === 0) return null;

    return (
        <div
            id={STUDENT_INSTRUCTOR_PROPOSALS_ANCHOR}
            className="scroll-mt-24 space-y-3 border-t pt-4"
        >
            <div className="flex items-center gap-2 text-sm font-bold">
                <MessageSquare className="size-4" aria-hidden="true" />
                Propozycje instruktora
            </div>
            <div className="space-y-2">
                {proposals.map((proposal) => (
                    <div
                        key={proposal.uuid}
                        className="bg-muted/40 space-y-3 rounded-none border p-3 text-sm"
                    >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="space-y-1">
                                <p className="font-bold">
                                    {proposal.proposedInstructorName}
                                </p>
                                <p className="text-muted-foreground">
                                    {proposal.reasonLabel} · ważna do{' '}
                                    <DateTime
                                        date={proposal.expiresAt}
                                        format="datetime"
                                    />
                                </p>
                            </div>
                            <Badge
                                variant={
                                    proposalStatusVariants[proposal.status]
                                }
                            >
                                {proposalStatusLabels[proposal.status]}
                            </Badge>
                        </div>

                        {proposal.previousAssignedInstructorName && (
                            <p className="text-muted-foreground">
                                Aktualne przypisanie:{' '}
                                {proposal.previousAssignedInstructorName}
                            </p>
                        )}
                        {proposal.previousPreferredInstructorName && (
                            <p className="text-muted-foreground">
                                Preferencja kursanta:{' '}
                                {proposal.previousPreferredInstructorName}
                            </p>
                        )}
                        {proposal.message && <p>{proposal.message}</p>}
                        {proposal.responseNote && (
                            <p className="text-muted-foreground">
                                {proposal.status === 'EXPIRED'
                                    ? 'Zamknięcie'
                                    : 'Odpowiedź'}
                                : {proposal.responseNote}
                            </p>
                        )}
                        <p className="text-muted-foreground">
                            Wysłano <DateTime date={proposal.createdAt} />
                            {proposal.createdByName && (
                                <span> · {proposal.createdByName}</span>
                            )}
                        </p>

                        {canManageInstructor && proposal.isActive && (
                            <StudentInstructorProposalCancelForm
                                schoolSlug={schoolSlug}
                                courseUuid={courseUuid}
                                proposalUuid={proposal.uuid}
                            />
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};
