'use client';

import { useMemo, useState, useTransition } from 'react';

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
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Switch } from '@/components/ui/switch';

import type { SchoolBranches } from '../../szkola/lib/branches/schemas';
import { updateStaffBranchesAction } from '../lib/branchActions';

interface StaffBranchesCardProps {
    schoolSlug: string;
    staffUuid: string;
    branches: SchoolBranches;
    allBranches: boolean;
    branchUuids: string[];
    canEdit: boolean;
    isSelf: boolean;
}

const sameSet = (a: string[], b: string[]) =>
    a.length === b.length && [...a].sort().join() === [...b].sort().join();

// Narrowing someone's branches narrows their access, so this shares the gate
// with the permission editor (UST-02). A member without a pinned branch and
// without the school-wide marker reaches nothing — the fail-closed reading the
// backend documents — so the summary says so plainly.
export const StaffBranchesCard = ({
    schoolSlug,
    staffUuid,
    branches,
    allBranches,
    branchUuids,
    canEdit,
    isSelf,
}: StaffBranchesCardProps) => {
    // A deactivated branch can still hold a past assignment; keep it selectable
    // to show the current state, but a school assigns new people to live ones.
    const selectableBranches = useMemo(
        () => branches.filter((branch) => branch.isActive),
        [branches],
    );
    const branchName = useMemo(
        () => new Map(branches.map((branch) => [branch.uuid, branch.name])),
        [branches],
    );

    const [draftAll, setDraftAll] = useState(allBranches);
    const [draftUuids, setDraftUuids] = useState<string[]>(branchUuids);
    const [saving, startSaving] = useTransition();

    const dirty = draftAll !== allBranches || !sameSet(draftUuids, branchUuids);

    const toggleBranch = (uuid: string, checked: boolean) =>
        setDraftUuids((current) =>
            checked
                ? [...current, uuid]
                : current.filter((value) => value !== uuid),
        );

    const handleSave = () => {
        startSaving(async () => {
            const result = await updateStaffBranchesAction(
                schoolSlug,
                staffUuid,
                { allBranches: draftAll, branchUuids: draftUuids },
            );
            if (result.success) toast.success(result.message);
            else
                toast.error(
                    result.message ?? 'Nie udało się zapisać oddziałów.',
                );
        });
    };

    if (!canEdit || isSelf) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Oddziały</CardTitle>
                    <CardDescription>
                        {isSelf
                            ? 'Własnego przydziału do oddziałów nie zmienia się tutaj.'
                            : 'Oddziały, w których ta osoba pracuje.'}
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                    {allBranches ? (
                        <Badge>Wszystkie oddziały</Badge>
                    ) : branchUuids.length > 0 ? (
                        branchUuids.map((uuid) => (
                            <Badge key={uuid} variant="secondary">
                                {branchName.get(uuid) ?? 'Oddział'}
                            </Badge>
                        ))
                    ) : (
                        <p className="text-muted-foreground text-sm">
                            Brak przypisanego oddziału.
                        </p>
                    )}
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Oddziały</CardTitle>
                <CardDescription>
                    Wybierz, do których oddziałów sięga ta osoba. Zmiana
                    obowiązuje od razu.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                    <Label htmlFor="branches-all" className="font-normal">
                        Dostęp do wszystkich oddziałów
                    </Label>
                    <Switch
                        id="branches-all"
                        checked={draftAll}
                        disabled={saving}
                        onCheckedChange={setDraftAll}
                    />
                </div>

                {draftAll ? (
                    <p className="text-muted-foreground text-sm">
                        Ta osoba sięga do każdego oddziału szkoły, także tych
                        dodanych w przyszłości.
                    </p>
                ) : selectableBranches.length > 0 ? (
                    <div className="space-y-3">
                        {selectableBranches.map((branch) => (
                            <div
                                key={branch.uuid}
                                className="flex items-center justify-between gap-3"
                            >
                                <Label
                                    htmlFor={`branch-${branch.uuid}`}
                                    className="font-normal"
                                >
                                    {branch.name}
                                    {branch.isDefault ? ' (Główny)' : ''}
                                </Label>
                                <Checkbox
                                    id={`branch-${branch.uuid}`}
                                    checked={draftUuids.includes(branch.uuid)}
                                    disabled={saving}
                                    onCheckedChange={(value) =>
                                        toggleBranch(
                                            branch.uuid,
                                            value === true,
                                        )
                                    }
                                />
                            </div>
                        ))}
                        {draftUuids.length === 0 ? (
                            <p className="text-muted-foreground text-sm">
                                Bez zaznaczonego oddziału ta osoba nie sięga do
                                żadnego.
                            </p>
                        ) : null}
                    </div>
                ) : (
                    <p className="text-muted-foreground text-sm">
                        Szkoła ma tylko oddział główny. Dodaj kolejne w
                        ustawieniach, aby zawęzić dostęp.
                    </p>
                )}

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
                    Zapisz oddziały
                </Button>
            </CardContent>
        </Card>
    );
};
