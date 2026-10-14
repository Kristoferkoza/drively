'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';

import { updateStaffMembershipStatusAction } from '../lib/actions/status';
import {
    getMembershipStatusActionCopy,
    getMembershipStatusDescription,
    getMembershipStatusPresentation,
    getReachableMembershipStatusTargets,
} from '../lib/membership-status';
import type { MembershipStatus } from '../lib/schemas';

interface StatusTransitionButtonProps {
    schoolSlug: string;
    staffUuid: string;
    target: MembershipStatus;
}

// One button per reachable target, each with its own confirmation:
// a destructive action names its effect and confirms before it fires
// (DESIGN.md), and suspending someone's access is exactly that kind of action.
const StatusTransitionButton = ({
    schoolSlug,
    staffUuid,
    target,
}: StatusTransitionButtonProps) => {
    const router = useRouter();
    const [pending, startTransition] = useTransition();
    const copy = getMembershipStatusActionCopy(target);

    return (
        <ConfirmDialog
            trigger={
                <Button
                    type="button"
                    variant={
                        copy.destructive ? 'destructive-outline' : 'outline'
                    }
                    size="sm"
                    disabled={pending}
                >
                    {copy.buttonLabel}
                    {pending && <Spinner />}
                </Button>
            }
            variant={copy.destructive ? 'destructive' : 'default'}
            title={copy.dialogTitle}
            description={copy.dialogDescription}
            confirmLabel={copy.confirmLabel}
            onConfirm={() => {
                startTransition(async () => {
                    const result = await updateStaffMembershipStatusAction(
                        schoolSlug,
                        staffUuid,
                        target,
                    );
                    if (result.success) {
                        toast.success(result.message ?? copy.successMessage);
                        router.refresh();
                    } else {
                        toast.error(result.message ?? copy.errorMessage);
                    }
                });
            }}
        />
    );
};

interface StaffMembershipStatusCardProps {
    schoolSlug: string;
    staffUuid: string;
    status: MembershipStatus;
    canEdit: boolean;
    isSelf: boolean;
}

// Suspension and revocation existed end-to-end on the backend with no screen to
// trigger them, so a school parting ways with someone had only a permission
// preset, which leaves them an active team member.
export const StaffMembershipStatusCard = ({
    schoolSlug,
    staffUuid,
    status,
    canEdit,
    isSelf,
}: StaffMembershipStatusCardProps) => {
    const targets = getReachableMembershipStatusTargets(status);
    const presentation = getMembershipStatusPresentation(status);
    const canAct = canEdit && !isSelf && targets.length > 0;

    return (
        <Card>
            <CardHeader>
                <CardTitle>Status członkostwa</CardTitle>
                <CardDescription>
                    {getMembershipStatusDescription(status, canEdit)}
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <Badge variant={presentation.variant}>
                    {presentation.label}
                </Badge>
                {isSelf && canEdit && (
                    <p className="text-muted-foreground text-sm">
                        Własnego członkostwa nie kończy się tutaj, zrobi to inna
                        osoba zarządzająca kadrą.
                    </p>
                )}
                {canAct && (
                    <div className="flex flex-wrap gap-2">
                        {targets.map((target) => (
                            <StatusTransitionButton
                                key={target}
                                schoolSlug={schoolSlug}
                                staffUuid={staffUuid}
                                target={target}
                            />
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
};
