'use client';

import { useState } from 'react';

import { Check } from 'lucide-react';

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
import { Label } from '@/components/ui/label';
import { Radio, RadioGroup } from '@/components/ui/radio';

import {
    WORK_PERMISSION_PRESET_OPTIONS,
    type WorkPermissionPresetKey,
} from '@/lib/work-permissions';

import type { PendingStaffMember } from '../lib/schemas';

interface ApprovePendingRequestDialogProps {
    request: PendingStaffMember;
    onApprove?: (
        request: PendingStaffMember,
        preset: WorkPermissionPresetKey,
    ) => void;
    disabled?: boolean;
}

// Approving grants what is picked here. Nothing is preselected, the
// old one-click approval handed out the full instructor preset by default, and
// a default nobody chose is exactly what least-privilege has to rule out.
export const ApprovePendingRequestDialog = ({
    request,
    onApprove,
    disabled = false,
}: ApprovePendingRequestDialogProps) => {
    const [open, setOpen] = useState(false);
    const [preset, setPreset] = useState<WorkPermissionPresetKey | null>(null);

    const handleOpenChange = (nextOpen: boolean) => {
        setOpen(nextOpen);
        if (!nextOpen) setPreset(null);
    };

    return (
        <AlertDialog open={open} onOpenChange={handleOpenChange}>
            <AlertDialogTrigger asChild>
                <Button
                    size="sm"
                    type="button"
                    icon={Check}
                    disabled={disabled}
                >
                    Zatwierdź
                </Button>
            </AlertDialogTrigger>

            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>
                        Jaki dostęp otrzyma ta osoba?
                    </AlertDialogTitle>

                    <AlertDialogDescription>
                        Zatwierdzasz zgłoszenie użytkownika{' '}
                        <strong>{request.fullName}</strong>. Wybrany zestaw
                        zaczyna obowiązywać od razu i jest tylko punktem
                        startowym: późniejsze zmiany robi się pojedynczo w
                        sekcji „Dostęp” karty pracownika.
                    </AlertDialogDescription>
                </AlertDialogHeader>

                <RadioGroup
                    value={preset ?? ''}
                    onValueChange={(value) =>
                        setPreset(value as WorkPermissionPresetKey)
                    }
                    aria-label="Zestaw uprawnień"
                >
                    {WORK_PERMISSION_PRESET_OPTIONS.map((option) => (
                        <div
                            key={option.key}
                            className="flex items-start gap-3"
                        >
                            <Radio
                                value={option.key}
                                id={`preset-${request.uuid}-${option.key}`}
                                className="mt-1"
                            />
                            <Label
                                htmlFor={`preset-${request.uuid}-${option.key}`}
                                className="flex-col items-start gap-1 font-normal max-sm:min-h-11"
                            >
                                <span className="font-bold">
                                    {option.label}
                                </span>
                                <span className="text-muted-foreground text-sm">
                                    {option.description}
                                </span>
                            </Label>
                        </div>
                    ))}
                </RadioGroup>

                <AlertDialogFooter>
                    <AlertDialogCancel>Anuluj</AlertDialogCancel>
                    <AlertDialogAction
                        disabled={preset === null}
                        onClick={() => {
                            if (preset) onApprove?.(request, preset);
                        }}
                    >
                        Nadaj dostęp
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
};
