'use client';

import { useState, useTransition } from 'react';

import { Save } from 'lucide-react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Switch } from '@/components/ui/switch';

import {
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
    OFFICE_WORK_PERMISSIONS,
    PERMISSION_KEYS,
    getPermissionLabel,
    type PermissionKey,
    type WorkPermissions,
} from '@/lib/work-permissions';
import { safeGet } from '@/utils/safeGet';

import { updateStaffPermissionsAction } from '../lib/permissionActions';

interface StaffPermissionsCardProps {
    schoolUuid: string;
    staffUuid: string;
    permissions: WorkPermissions;
    canEdit: boolean;
    isSelf: boolean;
}

// Presets are application sugar (ABAC-05): they fill the form, the keys are what
// gets saved. Ordered by increasing access so the least-privilege option reads
// first.
const PRESETS: { label: string; permissions: WorkPermissions }[] = [
    { label: 'Bez uprawnień', permissions: EMPTY_WORK_PERMISSIONS },
    { label: 'Instruktor', permissions: INSTRUCTOR_WORK_PERMISSIONS },
    { label: 'Sekretariat', permissions: OFFICE_WORK_PERMISSIONS },
    { label: 'Pełny dostęp', permissions: MANAGER_WORK_PERMISSIONS },
];

// The keys are listed flat, in the order the backend declares them. Grouping
// them by module would mean restating a mapping the backend owns (ABAC-04), and
// a grouping that drifts from the policy is worse than no grouping at all.
export const StaffPermissionsCard = ({
    schoolUuid,
    staffUuid,
    permissions,
    canEdit,
    isSelf,
}: StaffPermissionsCardProps) => {
    const [draft, setDraft] = useState<WorkPermissions>(permissions);
    const [saving, startSaving] = useTransition();

    const dirty = PERMISSION_KEYS.some(
        (key) => safeGet(draft, key) !== safeGet(permissions, key),
    );

    const toggle = (key: PermissionKey, value: boolean) =>
        setDraft((current) => ({ ...current, [key]: value }));

    const handleSave = () => {
        startSaving(async () => {
            const result = await updateStaffPermissionsAction(
                schoolUuid,
                staffUuid,
                draft,
            );
            if (result.success) toast.success(result.message);
            else
                toast.error(
                    result.message ?? 'Nie udało się zapisać uprawnień.',
                );
        });
    };

    if (!canEdit || isSelf) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Role i uprawnienia</CardTitle>
                    {isSelf ? (
                        <CardDescription>
                            Własnych uprawnień nie zmienia się tutaj — zrobi to
                            inna osoba zarządzająca kadrą.
                        </CardDescription>
                    ) : null}
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                    {PERMISSION_KEYS.map((permission) =>
                        safeGet(permissions, permission) ? (
                            <Badge key={permission}>
                                {getPermissionLabel(permission)}
                            </Badge>
                        ) : null,
                    )}
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Role i uprawnienia</CardTitle>
                <CardDescription>
                    Zmiana obowiązuje od razu i zostaje w historii członkostwa.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2">
                    {PRESETS.map((preset) => (
                        <Button
                            key={preset.label}
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={saving}
                            onClick={() => setDraft(preset.permissions)}
                        >
                            {preset.label}
                        </Button>
                    ))}
                </div>

                <div className="space-y-3">
                    {PERMISSION_KEYS.map((permission) => (
                        <div
                            key={permission}
                            className="flex items-center justify-between gap-3"
                        >
                            <Label
                                htmlFor={`permission-${permission}`}
                                className="font-normal"
                            >
                                {getPermissionLabel(permission)}
                            </Label>
                            <Switch
                                id={`permission-${permission}`}
                                checked={safeGet(draft, permission) === true}
                                disabled={saving}
                                onCheckedChange={(value) =>
                                    toggle(permission, value)
                                }
                            />
                        </div>
                    ))}
                </div>

                <Button
                    type="button"
                    className="w-full"
                    disabled={!dirty || saving}
                    onClick={handleSave}
                >
                    {saving ? (
                        <Spinner />
                    ) : (
                        <Save className="size-4" aria-hidden="true" />
                    )}
                    Zapisz uprawnienia
                </Button>
            </CardContent>
        </Card>
    );
};
