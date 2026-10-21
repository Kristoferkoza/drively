'use client';

import { useState, useTransition } from 'react';

import { Save } from 'lucide-react';
import { toast } from 'sonner';

import { Heading } from '@/components/Heading';
import { StickyCTAWrapper } from '@/components/StickyCTAWrapper';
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
import { Radio, RadioGroup } from '@/components/ui/radio';
import { Switch } from '@/components/ui/switch';

import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import { cn } from '@/lib/cn';
import {
    getPermissionLabel,
    type DataScope,
    type PermissionKey,
    type WorkPermissions,
} from '@/lib/work-permissions';

import { updateStaffAccessAction } from '../lib/actions/permission';
import type { PermissionCatalog } from '../lib/types';
import {
    PAIR_LEVELS,
    SCOPES,
    applyLevel,
    groupCounts,
    groupKeys,
    held,
    levelOf,
    scopeLabel,
} from './staff-access-levels';

interface StaffAccessCardProps {
    branchUuids: string[];
    schoolSlug: string;
    staffUuid: string;
    permissions: WorkPermissions;
    dataScope: DataScope;
    catalog: PermissionCatalog;
    canEdit: boolean;
    isSelf: boolean;
    // Read at save time, not kept in state: a save on another card refreshes it.
    updatedAt: Date;
}

export const StaffAccessCard = ({
    schoolSlug,
    staffUuid,
    permissions,
    dataScope,
    catalog,
    branchUuids,
    canEdit,
    isSelf,
    updatedAt,
}: StaffAccessCardProps) => {
    const [draft, setDraft] = useState<WorkPermissions>(permissions);
    const [scope, setScope] = useState<DataScope>(dataScope);
    const [draftBranches, setDraftBranches] = useState<string[]>(branchUuids);
    const [saving, startSaving] = useTransition();

    const dirty =
        scope !== dataScope ||
        draftBranches.length !== branchUuids.length ||
        draftBranches.some((uuid) => !branchUuids.includes(uuid)) ||
        catalog.groups
            .flatMap(groupKeys)
            .some((key) => held(draft, key) !== held(permissions, key));
    const { discardDialog } = useUnsavedChangesGuard(dirty);

    const branches = catalog.branches;
    const implications = catalog.implications.filter((item) =>
        held(draft, item.when),
    );

    const handleSave = () => {
        startSaving(async () => {
            const result = await updateStaffAccessAction(
                schoolSlug,
                staffUuid,
                {
                    permissions: draft,
                    dataScope: scope,
                    branchUuids: draftBranches,
                },
                updatedAt.toISOString(),
            );
            if (result.success) toast.success(result.message);
            else
                toast.error(
                    result.message ??
                        'Nie udało się zapisać dostępu. Spróbuj ponownie za chwilę.',
                );
        });
    };

    if (!canEdit || isSelf) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Dostęp</CardTitle>
                    <CardDescription>
                        {isSelf
                            ? 'Własnego dostępu nie zmienia się tutaj, zrobi to inna osoba zarządzająca kadrą.'
                            : scopeLabel(dataScope)}
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                    <Badge variant="default">{scopeLabel(dataScope)}</Badge>
                    {catalog.groups
                        .flatMap(groupKeys)
                        .map((key) =>
                            held(permissions, key) ? (
                                <Badge key={key}>
                                    {getPermissionLabel(key as PermissionKey)}
                                </Badge>
                            ) : null,
                        )}
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            {discardDialog}
            <CardHeader>
                <CardTitle>Dostęp</CardTitle>
                <CardDescription>
                    Zmiana obowiązuje od razu i zostaje w historii członkostwa.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <section className="space-y-2">
                    <Heading level={3} size="label">
                        Czyje dane widzi
                    </Heading>
                    <RadioGroup
                        value={scope}
                        onValueChange={(value) => setScope(value as DataScope)}
                        disabled={saving}
                    >
                        {SCOPES.map(([value, label, hint]) => (
                            <Label
                                key={value}
                                htmlFor={`data-scope-${value}`}
                                className={cn(
                                    'flex cursor-pointer items-start gap-3 rounded-lg border p-3 font-normal max-sm:min-h-11',
                                    scope === value
                                        ? 'border-primary bg-primary/5'
                                        : 'hover:border-muted-foreground/40',
                                )}
                            >
                                <Radio
                                    id={`data-scope-${value}`}
                                    value={value}
                                    className="mt-1"
                                />
                                <span>
                                    <span className="font-bold">{label}</span>
                                    <span className="text-muted-foreground block text-xs">
                                        {hint}
                                    </span>
                                </span>
                            </Label>
                        ))}
                    </RadioGroup>

                    {scope === 'branches' && (
                        <div className="ml-7 space-y-2">
                            {branches.map((branch) => (
                                <div
                                    key={branch.uuid}
                                    className="flex items-center justify-between gap-3"
                                >
                                    <Label
                                        htmlFor={`branch-${branch.uuid}`}
                                        className="text-sm font-normal max-sm:min-h-11"
                                    >
                                        {branch.name}
                                    </Label>
                                    <Switch
                                        id={`branch-${branch.uuid}`}
                                        checked={draftBranches.includes(
                                            branch.uuid,
                                        )}
                                        disabled={saving}
                                        onCheckedChange={(value) =>
                                            setDraftBranches((current) =>
                                                value
                                                    ? [...current, branch.uuid]
                                                    : current.filter(
                                                          (uuid) =>
                                                              uuid !==
                                                              branch.uuid,
                                                      ),
                                            )
                                        }
                                    />
                                </div>
                            ))}
                            {branches.length === 0 && (
                                <p className="text-muted-foreground text-sm">
                                    Szkoła nie ma jeszcze oddziałów.
                                </p>
                            )}
                        </div>
                    )}
                </section>

                <section className="space-y-3">
                    <Heading level={3} size="label">
                        Co może robić
                    </Heading>
                    {catalog.groups.map((group) => {
                        const counts = groupCounts(draft, group);
                        const granted = implications.filter(
                            (item) => item.group === group.key,
                        );
                        return (
                            <div
                                key={group.key}
                                className="rounded-lg border p-3"
                            >
                                <div className="mb-2 flex items-center justify-between">
                                    <span className="font-bold">
                                        {group.label}
                                    </span>
                                    <span className="text-muted-foreground text-xs tabular-nums">
                                        {counts.set} z {counts.total}
                                    </span>
                                </div>

                                <div className="space-y-3">
                                    {group.pairs.map((pair) => {
                                        const level = levelOf(
                                            draft,
                                            pair.viewKey,
                                            pair.manageKey,
                                        );
                                        return (
                                            <div
                                                key={pair.key}
                                                className="flex flex-wrap items-center justify-between gap-2"
                                            >
                                                <span className="text-sm">
                                                    {pair.label}
                                                </span>
                                                <div className="inline-flex overflow-hidden rounded-md border">
                                                    {PAIR_LEVELS.map(
                                                        (option) => (
                                                            <button
                                                                key={
                                                                    option.value
                                                                }
                                                                type="button"
                                                                disabled={
                                                                    saving
                                                                }
                                                                aria-pressed={
                                                                    level ===
                                                                    option.value
                                                                }
                                                                className={cn(
                                                                    // A thumb's height on a phone.
                                                                    'px-3 py-1 text-xs max-sm:min-h-11',
                                                                    level ===
                                                                        option.value
                                                                        ? 'bg-primary text-primary-foreground font-bold'
                                                                        : 'text-muted-foreground hover:bg-muted',
                                                                )}
                                                                onClick={() =>
                                                                    setDraft(
                                                                        (
                                                                            current,
                                                                        ) =>
                                                                            applyLevel(
                                                                                current,
                                                                                pair.viewKey,
                                                                                pair.manageKey,
                                                                                option.value,
                                                                            ),
                                                                    )
                                                                }
                                                            >
                                                                {option.label}
                                                            </button>
                                                        ),
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}

                                    {group.flags.map((flag) => (
                                        <div
                                            key={flag.key}
                                            className="flex items-center justify-between gap-3"
                                        >
                                            <Label
                                                htmlFor={`permission-${flag.key}`}
                                                className="text-sm font-normal max-sm:min-h-11"
                                            >
                                                {flag.label}
                                            </Label>
                                            <Switch
                                                id={`permission-${flag.key}`}
                                                checked={held(draft, flag.key)}
                                                disabled={saving}
                                                onCheckedChange={(value) =>
                                                    setDraft((current) => ({
                                                        ...current,
                                                        [flag.key]: value,
                                                    }))
                                                }
                                            />
                                        </div>
                                    ))}

                                    {/* Access granted through a key from another group, shown so the control above
                                        does not read as the whole truth about this area. */}
                                    {granted.map((item) => (
                                        <div
                                            key={`${item.when}-${item.label}`}
                                            className="text-muted-foreground flex items-start justify-between gap-3 text-sm"
                                        >
                                            <span>
                                                {item.label}
                                                <span className="bg-muted mt-0.5 ml-2 inline-block rounded-md px-2 py-0.5 text-xs">
                                                    przyznane przez „{item.via}”
                                                </span>
                                            </span>
                                            <Switch checked disabled />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </section>

                <StickyCTAWrapper className="bg-card/80 -mx-6 px-6">
                    <Button
                        type="button"
                        icon={Save}
                        disabled={!dirty || saving}
                        onClick={handleSave}
                    >
                        Zapisz zmiany
                    </Button>
                </StickyCTAWrapper>
            </CardContent>
        </Card>
    );
};
