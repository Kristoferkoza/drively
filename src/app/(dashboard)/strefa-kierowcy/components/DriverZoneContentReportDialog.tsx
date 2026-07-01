'use client';

import { useActionState, useState } from 'react';

import { Flag, ShieldAlert } from 'lucide-react';

import { SingleSelect } from '@/components/select';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import type { FormState } from '@/types/formState';

import { reportDriverZoneContent } from '../lib/actions';
import type {
    DriverZoneContentReportReason,
    DriverZonePostKind,
} from '../lib/schemas';

const REPORT_REASONS: Array<{
    value: DriverZoneContentReportReason;
    label: string;
}> = [
    { value: 'SPAM', label: 'Spam' },
    { value: 'SCAM', label: 'Oszustwo' },
    { value: 'OUTDATED', label: 'Nieaktualne' },
    { value: 'FACTUAL_ERROR', label: 'Błąd merytoryczny' },
    { value: 'RULES_VIOLATION', label: 'Naruszenie regulaminu' },
    { value: 'OTHER', label: 'Inny powód' },
];

const INITIAL_STATE: FormState = { success: false };

interface DriverZoneContentReportDialogProps {
    postUuid: string;
    kind: DriverZonePostKind;
    isReportedByMe: boolean;
    className?: string;
}

export const DriverZoneContentReportDialog = ({
    postUuid,
    kind,
    isReportedByMe,
    className,
}: DriverZoneContentReportDialogProps) => {
    const [open, setOpen] = useState(false);
    const action = reportDriverZoneContent.bind(null, postUuid, kind);
    const [state, formAction, pending] = useActionState(action, INITIAL_STATE);

    useFormStateToast(state, {
        onSuccess: () => setOpen(false),
    });

    if (isReportedByMe) {
        return (
            <Button
                type="button"
                variant="outline"
                size="sm"
                disabled
                className={className}
            >
                <ShieldAlert className="size-4 shrink-0" aria-hidden="true" />
                Zgłoszono
            </Button>
        );
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    type="button"
                    variant="destructive-outline"
                    size="sm"
                    className={className}
                >
                    <Flag className="size-4 shrink-0" aria-hidden="true" />
                    Zgłoś treść
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Zgłoś problem z treścią</DialogTitle>
                    <DialogDescription>
                        Wybierz powód zgłoszenia. Moderatorzy Drivingo sprawdzą
                        wpis i w razie potrzeby ukryją go albo poprawią.
                    </DialogDescription>
                </DialogHeader>

                <form action={formAction} className="space-y-4">
                    <SingleSelect
                        id="driver-zone-report-reason"
                        name="reason"
                        label="Powód zgłoszenia"
                        placeholder="Wybierz powód"
                        options={REPORT_REASONS}
                        defaultValue=""
                        showClearOption={false}
                        required
                        disabled={pending}
                    />

                    <div className="space-y-2">
                        <Label htmlFor="driver-zone-report-note">
                            Dodatkowy opis
                        </Label>
                        <Textarea
                            id="driver-zone-report-note"
                            name="note"
                            maxLength={500}
                            placeholder="Opcjonalnie opisz, co jest nie tak z tym wpisem."
                            className="min-h-28"
                        />
                        <p className="text-muted-foreground text-xs">
                            Opis jest opcjonalny, ale pomaga szybciej ocenić
                            zgłoszenie.
                        </p>
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="ghost"
                            disabled={pending}
                            onClick={() => setOpen(false)}
                        >
                            Anuluj
                        </Button>
                        <Button
                            type="submit"
                            variant="destructive"
                            disabled={pending}
                        >
                            Wyślij zgłoszenie
                            {pending && <Spinner />}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};
