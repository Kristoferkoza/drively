import Link from 'next/link';

import {
    Clock3,
    MessageSquareText,
    PhoneCall,
    UserRoundCog,
} from 'lucide-react';

import { IconText } from '@/components/IconText';
import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { schoolRoutes } from '@/lib/routes';

import type { PendingInstructorProposal } from '../../(students)/lib/schemas';
import { OperationsQueueCard } from './OperationsQueueCard';

const PENDING_PROPOSALS_LIMIT = 4;
const EMPTY_DESCRIPTION =
    'Aktywne propozycje zmiany instruktora pojawią się tutaj, dopóki kursant ich nie zaakceptuje, nie odrzuci albo dopóki nie wygasną.';

const getStudentInstructorHref = (schoolSlug: string, courseUuid: string) =>
    schoolRoutes.studentTab.format({
        schoolSlug,
        courseUuid,
        tab: 'instruktor',
    });

export const PendingInstructorProposalsCard = ({
    schoolSlug,
    proposals,
    marker,
}: {
    schoolSlug: string;
    proposals: PendingInstructorProposal[];
    /** Set on the standalone tab, where this card is the whole subject. */
    marker?: boolean;
}) => (
    <OperationsQueueCard
        title="Propozycje instruktora"
        marker={marker}
        description="Oczekują na decyzję kursanta"
        icon={UserRoundCog}
        iconColor="yellow"
        headerAction={
            <Button variant="outline" size="sm" asChild>
                <Link href={schoolRoutes.students.format({ schoolSlug })}>
                    Kursanci
                </Link>
            </Button>
        }
        items={proposals}
        limit={PENDING_PROPOSALS_LIMIT}
        itemKey={(proposal) => proposal.uuid}
        empty={{
            icon: UserRoundCog,
            title: 'Brak propozycji do obserwowania',
            description: EMPTY_DESCRIPTION,
        }}
        moreSuffix="propozycji"
    >
        {(proposal) => (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-2">
                    <div className="space-y-1">
                        <Link
                            href={getStudentInstructorHref(
                                schoolSlug,
                                proposal.enrollmentUuid,
                            )}
                            className="hover:text-primary-text block truncate text-sm font-bold transition-colors max-sm:py-3"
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
                                {proposal.previousAssignedInstructorName}
                            </IconText>
                        )}

                        {proposal.studentPhone && (
                            <IconText
                                icon={PhoneCall}
                                iconClassName="size-3"
                                className="truncate"
                            >
                                <a
                                    href={`tel:${proposal.studentPhone.replace(/\s/g, '')}`}
                                    className="hover:text-primary-text relative transition-colors max-sm:after:absolute max-sm:after:-inset-x-2 max-sm:after:-inset-y-[13px] max-sm:after:content-['']"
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
                        <DateTime date={proposal.expiresAt} format="datetime" />
                    </p>
                </div>
            </div>
        )}
    </OperationsQueueCard>
);
