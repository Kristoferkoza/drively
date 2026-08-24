'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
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

import {
    getMembershipStatusActionCopy,
    getMembershipStatusPresentation,
    getReachableMembershipStatusTargets,
} from '../lib/membershipStatus';
import type { MembershipStatus } from '../lib/schemas';
import { updateStaffMembershipStatusAction } from '../lib/statusActions';

interface StatusTransitionButtonProps {
    schoolSlug: string;
    staffUuid: string;
    target: MembershipStatus;
}

// One button per reachable target (QA-WEB-037), each with its own confirmation:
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
        <AlertDialog>
            <AlertDialogTrigger asChild>
                <Button
                    type="button"
                    variant={copy.destructive ? 'destructive' : 'outline'}
                    size="sm"
                    disabled={pending}
                >
                    {copy.buttonLabel}
                    {pending && <Spinner />}
                </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{copy.dialogTitle}</AlertDialogTitle>
                    <AlertDialogDescription>
                        {copy.dialogDescription}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Anuluj</AlertDialogCancel>
                    <AlertDialogAction
                        onClick={() => {
                            startTransition(async () => {
                                const result =
                                    await updateStaffMembershipStatusAction(
                                        schoolSlug,
                                        staffUuid,
                                        target,
                                    );
                                if (result.success) {
                                    toast.success(
                                        result.message ?? copy.successMessage,
                                    );
                                    router.refresh();
                                } else {
                                    toast.error(
                                        result.message ?? copy.errorMessage,
                                    );
                                }
                            });
                        }}
                    >
                        {copy.confirmLabel}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
};

interface StaffMembershipStatusCardProps {
    schoolSlug: string;
    staffUuid: string;
    status: MembershipStatus;
    canEdit: boolean;
    isSelf: boolean;
}

// QA-WEB-037: suspension and revocation existed end-to-end on the backend
// (audit trail, mobile kill-switch) with no screen to trigger them, so a
// school that parted ways with someone had only "Bez uprawnień" (a permission
// preset), which leaves them an active team member. This is that screen.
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
                    {status === 'revoked'
                        ? 'Członkostwo zostało zakończone i nie da się go przywrócić.'
                        : 'Zmiana obowiązuje od razu i zostaje w historii członkostwa.'}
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
