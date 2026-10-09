import { MessageSquare, UserRoundCheck } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { DateTime } from '@/components/time/DateTime';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { FormState } from '@/types/form-state';

import { COURSE_INSTRUCTOR_PROPOSAL_ANCHOR } from '../lib/course-paths';
import { getInstructorProposalLead } from '../lib/instructor-proposal';
import type { InstructorAssignmentProposal, MyCourse } from '../lib/schemas';
import { ProposalResponseForm } from './ProposalResponseForm';

interface CourseInstructorProposalsCardProps {
    courseUuid: string;
    proposals: MyCourse['instructorAssignmentProposals'];
    respondAction: (prev: FormState, formData: FormData) => Promise<FormState>;
    /** Why the card stands where it does, e.g. above a calendar it leaves empty. */
    note?: string;
}

const proposalStatusLabels = {
    PENDING: 'Oczekuje na Twoją odpowiedź',
    ACCEPTED: 'Zaakceptowana',
    DECLINED: 'Odrzucona',
    EXPIRED: 'Wygasła',
    CANCELLED: 'Anulowana przez szkołę',
} as const satisfies Record<InstructorAssignmentProposal['status'], string>;

const proposalStatusVariants = {
    PENDING: 'pending',
    ACCEPTED: 'success',
    DECLINED: 'destructive',
    EXPIRED: 'secondary',
    CANCELLED: 'secondary',
} as const satisfies Record<
    InstructorAssignmentProposal['status'],
    BadgeVariant
>;

export const CourseInstructorProposalsCard = ({
    courseUuid,
    proposals,
    respondAction,
    note,
}: CourseInstructorProposalsCardProps) => {
    if (proposals.length === 0) return null;

    return (
        <Card id={COURSE_INSTRUCTOR_PROPOSAL_ANCHOR} className="scroll-mt-6">
            <CardHeader>
                <IconText icon={UserRoundCheck} iconTone="primary">
                    <CardTitle>Propozycja instruktora</CardTitle>
                </IconText>
                {note && (
                    <p className="text-muted-foreground text-sm">{note}</p>
                )}
            </CardHeader>
            <CardContent className="space-y-3">
                {proposals.map((proposal) => {
                    const lead = getInstructorProposalLead(proposal);
                    return (
                        <div
                            key={proposal.uuid}
                            className="bg-muted/40 space-y-3 rounded-md p-3 text-sm"
                        >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                                <div className="space-y-1">
                                    <p className="text-muted-foreground">
                                        {lead.text}
                                    </p>
                                    <IconText
                                        icon={UserRoundCheck}
                                        className="gap-2 font-bold"
                                    >
                                        {proposal.proposedInstructorName}
                                    </IconText>
                                    <p className="text-muted-foreground">
                                        Propozycja ważna do{' '}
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

                            {proposal.previousPreferredInstructorName &&
                                lead.names !== 'preferred' && (
                                    <p className="text-muted-foreground">
                                        Twoja preferencja z zapisu:{' '}
                                        {
                                            proposal.previousPreferredInstructorName
                                        }
                                    </p>
                                )}
                            {proposal.previousAssignedInstructorName &&
                                lead.names !== 'assigned' && (
                                    <p className="text-muted-foreground">
                                        Obecne przypisanie:{' '}
                                        {
                                            proposal.previousAssignedInstructorName
                                        }
                                    </p>
                                )}
                            {proposal.message && <p>{proposal.message}</p>}
                            {proposal.responseNote && (
                                <p className="text-muted-foreground">
                                    {proposal.status === 'EXPIRED'
                                        ? 'Status'
                                        : 'Twoja odpowiedź'}
                                    : {proposal.responseNote}
                                </p>
                            )}

                            {proposal.isActive ? (
                                <div className="grid gap-2 sm:grid-cols-2">
                                    <ProposalResponseForm
                                        courseUuid={courseUuid}
                                        entityFieldName="proposalUuid"
                                        entityUuid={proposal.uuid}
                                        accepted
                                        acceptLabel="Akceptuję zmianę"
                                        declineLabel="Wolę poczekać"
                                        action={respondAction}
                                    />
                                    <ProposalResponseForm
                                        courseUuid={courseUuid}
                                        entityFieldName="proposalUuid"
                                        entityUuid={proposal.uuid}
                                        accepted={false}
                                        acceptLabel="Akceptuję zmianę"
                                        declineLabel="Wolę poczekać"
                                        action={respondAction}
                                    />
                                </div>
                            ) : (
                                <IconText
                                    icon={MessageSquare}
                                    className="text-muted-foreground gap-2"
                                >
                                    {proposal.status === 'EXPIRED' ? (
                                        'Propozycja wygasła po upływie terminu.'
                                    ) : proposal.respondedAt ? (
                                        <>
                                            Odpowiedź zapisana{' '}
                                            <DateTime
                                                date={proposal.respondedAt}
                                            />
                                        </>
                                    ) : (
                                        'Propozycja jest już zamknięta.'
                                    )}
                                </IconText>
                            )}
                        </div>
                    );
                })}
            </CardContent>
        </Card>
    );
};
