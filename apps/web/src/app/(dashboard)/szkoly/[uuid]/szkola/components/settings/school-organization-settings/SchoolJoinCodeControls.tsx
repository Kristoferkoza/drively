'use client';

import { useTransition } from 'react';

import { RefreshCw } from 'lucide-react';
import type { Control } from 'react-hook-form';
import { toast } from 'sonner';

import { SwitchFormField } from '@/components/form-fields';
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
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';

import { rotateSchoolJoinCodeAction } from '../../../lib/settings/actions';
import type { SchoolSettingsOrganizationUpdateInput } from '../../../lib/settings/schemas';

interface SchoolJoinCodeControlsProps {
    schoolUuid: string;
    joinCode: string;
    control: Control<SchoolSettingsOrganizationUpdateInput>;
    canEdit: boolean;
    disabled: boolean;
}

// ONB-03: the join code is a shared secret, so the panel has to offer both ways
// of taking it back. The switch closes the door without changing the code; the
// rotation changes the code and everyone still holding the old one is out.
export const SchoolJoinCodeControls = ({
    schoolUuid,
    joinCode,
    control,
    canEdit,
    disabled,
}: SchoolJoinCodeControlsProps) => {
    const [rotating, startRotation] = useTransition();

    const handleRotate = () => {
        startRotation(async () => {
            const result = await rotateSchoolJoinCodeAction(schoolUuid);
            if (result.success) toast.success(result.message);
            else
                toast.error(
                    result.message ?? 'Nie udało się wygenerować nowego kodu.',
                );
        });
    };

    return (
        <div className="space-y-3 sm:col-span-2">
            <div className="space-y-2">
                <Label htmlFor="joinCode">Kod dołączenia</Label>
                <div className="flex flex-col gap-2 sm:flex-row">
                    <Input
                        id="joinCode"
                        value={joinCode}
                        readOnly
                        aria-describedby="joinCode-help"
                        className="sm:flex-1"
                    />

                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button
                                type="button"
                                variant="outline"
                                disabled={!canEdit || rotating}
                                className="sm:w-auto"
                            >
                                {rotating ? (
                                    <Spinner />
                                ) : (
                                    <RefreshCw
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                )}
                                Wygeneruj nowy kod
                            </Button>
                        </AlertDialogTrigger>

                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>
                                    Unieważnić obecny kod?
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                    Stary kod przestanie działać natychmiast —
                                    każdy, kto go ma, straci możliwość wysłania
                                    zgłoszenia. Nowy kod trzeba przekazać
                                    zespołowi od nowa.
                                </AlertDialogDescription>
                            </AlertDialogHeader>

                            <AlertDialogFooter>
                                <AlertDialogCancel>Anuluj</AlertDialogCancel>
                                <AlertDialogAction onClick={handleRotate}>
                                    Unieważnij i wygeneruj nowy
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>
                <p id="joinCode-help" className="text-muted-foreground text-xs">
                    Kod służy do wysyłania próśb o dołączenie do kadry szkoły.
                </p>
            </div>

            <SwitchFormField
                control={control}
                name="joinCodeEnabled"
                label="Dołączanie przez kod"
                description="Po wyłączeniu nikt nie wyśle zgłoszenia tym kodem. Sam kod się nie zmienia — jeśli wyciekł, wygeneruj nowy."
                disabled={disabled}
            />
        </div>
    );
};
