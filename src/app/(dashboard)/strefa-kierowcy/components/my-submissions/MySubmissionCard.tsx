import Link from 'next/link';

import { FileText } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import { DriverZoneSubmissionStatusHistory } from '../DriverZoneSubmissionStatusHistory';

import type { DriverZoneModerationSubmission } from '../../lib/schemas';
import { MySubmissionBadges } from './MySubmissionBadges';
import { MySubmissionFeedbackNotice } from './MySubmissionFeedbackNotice';
import { MySubmissionInfoGrid } from './MySubmissionInfoGrid';
import { MySubmissionRenewJobOfferButton } from './MySubmissionRenewJobOfferButton';
import { MySubmissionStatusNotice } from './MySubmissionStatusNotice';
import {
    getMySubmissionDetailsHref,
    getMySubmissionSummary,
} from './mySubmissionHelpers';

interface MySubmissionCardProps {
    submission: DriverZoneModerationSubmission;
}

export const MySubmissionCard = ({ submission }: MySubmissionCardProps) => {
    const detailsHref = getMySubmissionDetailsHref(submission);
    const summary = getMySubmissionSummary(submission);
    const canRenewJobOffer =
        submission.kind === 'JOB_OFFER' && submission.status === 'PUBLISHED';

    return (
        <Card>
            <CardHeader className="space-y-4">
                <MySubmissionBadges submission={submission} />

                <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-start">
                    <div className="space-y-2">
                        <h2 className="text-xl font-bold text-balance">
                            {submission.title}
                        </h2>
                        <p className="text-muted-foreground max-w-3xl text-sm">
                            {submission.excerpt}
                        </p>
                        {summary.length > 0 && (
                            <p className="text-muted-foreground text-sm">
                                {summary.join(' · ')}
                            </p>
                        )}
                    </div>

                    {(detailsHref || canRenewJobOffer) && (
                        <div className="flex flex-col gap-2 sm:flex-row lg:flex-col">
                            {detailsHref && (
                                <Button
                                    asChild
                                    size="sm"
                                    variant="outline"
                                    className="w-full sm:w-auto"
                                >
                                    <Link href={detailsHref}>
                                        <FileText
                                            className="size-4 shrink-0"
                                            aria-hidden="true"
                                        />
                                        Zobacz wpis
                                    </Link>
                                </Button>
                            )}
                            {canRenewJobOffer && (
                                <MySubmissionRenewJobOfferButton
                                    postUuid={submission.uuid}
                                />
                            )}
                        </div>
                    )}
                </div>
            </CardHeader>

            <CardContent className="space-y-4">
                <MySubmissionInfoGrid submission={submission} />
                <MySubmissionStatusNotice submission={submission} />
                <MySubmissionFeedbackNotice submission={submission} />
                <DriverZoneSubmissionStatusHistory
                    items={submission.statusHistory}
                />
            </CardContent>
        </Card>
    );
};
