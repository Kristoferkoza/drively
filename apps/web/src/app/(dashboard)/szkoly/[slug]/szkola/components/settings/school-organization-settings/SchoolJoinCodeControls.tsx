'use client';

import { useState, useTransition } from 'react';

import { RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { PreferenceSwitchRow } from '@/app/(dashboard)/profil/preferencje/components/PreferenceSwitchRow';

import {
    rotateSchoolJoinCodeAction,
    setSchoolJoinCodeEnabledAction,
} from '../../../lib/settings/actions';

interface SchoolJoinCodeControlsProps {
    schoolSlug: string;
    joinCode: string;
    joinCodeEnabled: boolean;
    canEdit: boolean;
}

// The join code is a shared secret, so the panel has to offer both ways
// of taking it back. The switch closes the door without changing the code; the
// rotation changes the code and everyone still holding the old one is out.
export const SchoolJoinCodeControls = ({
    schoolSlug,
    joinCode,
    joinCodeEnabled,
    canEdit,
}: SchoolJoinCodeControlsProps) => {
    const [rotating, startRotation] = useTransition();
    const [enabled, setEnabled] = useState(joinCodeEnabled);
    const [toggling, startToggle] = useTransition();

    // Saved on the click, like the rotation beside it; a failure puts the switch back.
    const handleToggle = () => {
        const next = !enabled;
        setEnabled(next);
        startToggle(async () => {
            const result = await setSchoolJoinCodeEnabledAction(
                schoolSlug,
                next,
            );
            if (result.success) {
                toast.success(result.message);
                return;
            }
            setEnabled(!next);
            toast.error(
                result.message ?? 'Nie udało się zapisać dołączania przez kod.',
            );
        });
    };

    const handleRotate = () => {
        startRotation(async () => {
            const result = await rotateSchoolJoinCodeAction(schoolSlug);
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

                    <ConfirmDialog
                        variant="destructive"
                        trigger={
                            <Button
                                type="button"
                                variant="outline"
                                icon={RefreshCw}
                                loading={rotating}
                                disabled={!canEdit}
                                className="sm:w-auto"
                            >
                                Wygeneruj nowy kod
                            </Button>
                        }
                        title="Unieważnić obecny kod?"
                        description="Stary kod przestanie działać natychmiast, każdy, kto go ma, straci możliwość wysłania zgłoszenia. Nowy kod trzeba przekazać zespołowi od nowa."
                        confirmLabel="Unieważnij i wygeneruj nowy"
                        onConfirm={handleRotate}
                    />
                </div>
                <p id="joinCode-help" className="text-muted-foreground text-xs">
                    Kod służy do wysyłania próśb o dołączenie do kadry szkoły.
                </p>
            </div>

            <PreferenceSwitchRow
                id="joinCodeEnabled"
                title="Dołączanie przez kod"
                description="Po wyłączeniu nikt nie wyśle zgłoszenia tym kodem. Sam kod się nie zmienia, jeśli wyciekł, wygeneruj nowy."
                checked={enabled}
                onToggle={handleToggle}
                disabled={!canEdit || toggling}
            />
        </div>
    );
};
