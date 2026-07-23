'use client';

import { Mail, Phone } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { UserAvatar } from '@/components/UserAvatar';
import { DateTime } from '@/components/time/DateTime';
import { Card } from '@/components/ui/card';

import type { WorkPermissionPresetKey } from '@/lib/work-permissions';

import type { PendingStaffMember } from '../lib/schemas';
import { ApprovePendingRequestDialog } from './ApprovePendingRequestDialog';
import { RejectPendingRequestDialog } from './RejectPendingRequestDialog';

interface PendingRequestCardProps {
    request: PendingStaffMember;
    onApprove?: (
        request: PendingStaffMember,
        preset: WorkPermissionPresetKey,
    ) => void;
    onReject?: (request: PendingStaffMember) => void;
    disabled?: boolean;
}

export const PendingRequestCard = ({
    request,
    onApprove,
    onReject,
    disabled = false,
}: PendingRequestCardProps) => (
    <Card className="space-y-3 p-5">
        <div className="flex gap-3">
            <div className="flex items-center gap-2">
                <UserAvatar fullName={request.fullName} />

                <div>
                    <h3 className="font-bold">{request.fullName}</h3>
                    <span className="text-muted-foreground text-sm">
                        Wysłano <DateTime date={request.requestDate} />
                    </span>
                </div>
            </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
            <IconText
                icon={Mail}
                iconClassName="size-4"
                className="text-muted-foreground text-sm"
            >
                {request.email}
            </IconText>

            {request.phoneNumber && (
                <IconText
                    icon={Phone}
                    iconClassName="size-4"
                    className="text-muted-foreground text-sm"
                >
                    {request.phoneNumber}
                </IconText>
            )}
        </div>

        <div className="flex items-center gap-2 pt-1">
            <ApprovePendingRequestDialog
                request={request}
                onApprove={onApprove}
                disabled={disabled}
            />

            <RejectPendingRequestDialog
                request={request}
                onReject={onReject}
                disabled={disabled}
            />
        </div>
    </Card>
);
