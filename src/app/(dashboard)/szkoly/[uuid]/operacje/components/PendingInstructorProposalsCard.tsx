import Link from 'next/link';

import {
    Clock3,
    MessageSquareText,
    PhoneCall,
    UserRoundCog,
} from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { IconText } from '@/components/IconText';
import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { schoolRoutes } from '@/lib/routes';

import type { PendingInstructorProposal } from '../../(students)/lib/schemas';
import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';

const PENDING_PROPOSALS_LIMIT = 4;
const EMPTY_DESCRIPTION =
    'Aktywne propozycje zmiany instruktora pojawią się tutaj, dopóki kursant ich nie zaakceptuje, nie odrzuci albo dopóki nie wygasną.';

const getStudentInstructorHref = (schoolUuid: string, courseUuid: string) =>
    schoolRoutes.studentTab.format({
        schoolUuid,
        courseUuid,
        tab: 'instruktor',
    });

export const PendingInstructorProposalsCard = ({
    schoolUuid,
    proposals,
}: {
    schoolUuid: string;
    proposals: PendingInstructorProposal[];
}) => {
    const visibleProposals = proposals.slice(0, PENDING_PROPOSALS_LIMIT);
    const moreCount = Math.max(0, proposals.length - visibleProposals.length);

    return (
        <DashboardCardWrapper
            title="Propozycje instruktora"
            description="Oczekują na decyzję kursanta"
            schoolUuid={schoolUuid}
            icon={UserRoundCog}
            iconColor="yellow"
            headerRight={
                <Button variant="outline" size="sm" asChild>
                    <Link href={schoolRoutes.students.format({ schoolUuid })}>
                        Kursanci
                    </Link>
                </Button>
            }
            contentClassName="px-4 pt-2"
        >
            {visibleProposals.length === 0 ? (
                <EmptyState
                    icon={UserRoundCog}
                    title="Brak propozycji do obserwowania"
                    description={EMPTY_DESCRIPTION}
                    variant="inline"
                />
            ) : (
                <div className="space-y-3">
                    {visibleProposals.map((proposal) => (
                        <div
                            key={proposal.uuid}
                            className="bg-muted/50 rounded-md px-4 py-3"
                        >
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                <div className="min-w-0 space-y-2">
                                    <div className="space-y-1">
                                        <Link
                                            href={getStudentInstructorHref(
                                                schoolUuid,
                                                proposal.enrollmentUuid,
                                            )}
                                            className="hover:text-primary block truncate text-sm font-bold transition-colors"
                                        >
                                            {proposal.studentName}
                                        </Link>
                                        <p className="text-muted-foreground truncate text-xs">
                                            {proposal.courseLabel ||
                                                `Kurs kat. ${proposal.category}`}
                                        </p>
                                    </div>

                                    <div className="text-muted-foreground space-y-1 text-xs">
                                        <IconText
                                            icon={UserRoundCog}
                                            iconClassName="size-3"
                                            className="truncate"
                                        >
                                            Proponowany instruktor:{' '}
                                            {proposal.proposedInstructorName}
                                        </IconText>

                                        {proposal.previousAssignedInstructorName && (
                                            <IconText
                                                icon={Clock3}
                                                iconClassName="size-3"
                                                className="truncate"
                                            >
                                                Obecnie:{' '}
                                                {
                                                    proposal.previousAssignedInstructorName
                                                }
                                            </IconText>
                                        )}

                                        {proposal.studentPhone && (
                                            <IconText
                                                icon={PhoneCall}
                                                iconClassName="size-3"
                                                className="truncate"
                                            >
                                                <a
                                                    href={`tel:${proposal.studentPhone}`}
                                                    className="hover:text-primary transition-colors"
                                                >
                                                    {proposal.studentPhone}
                                                </a>
                                            </IconText>
                                        )}

                                        {proposal.message && (
                                            <IconText
                                                icon={MessageSquareText}
                                                iconClassName="size-3"
                                                className="line-clamp-2"
                                            >
                                                {proposal.message}
                                            </IconText>
                                        )}
                                    </div>
                                </div>

                                <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                                    <Badge
                                        variant={
                                            proposal.daysUntilExpires <= 1
                                                ? 'destructive'
                                                : 'secondary'
                                        }
                                        className="w-fit"
                                    >
                                        {proposal.reasonLabel}
                                    </Badge>
                                    <p className="text-muted-foreground text-xs">
                                        ważna do{' '}
                                        <DateTime
                                            date={proposal.expiresAt}
                                            format="datetime"
                                        />
                                    </p>
                                </div>
                            </div>
                        </div>
                    ))}

                    {moreCount > 0 && (
                        <p className="text-primary mt-1 text-center text-sm font-bold">
                            +{moreCount} więcej propozycji
                        </p>
                    )}
                </div>
            )}
        </DashboardCardWrapper>
    );
};
