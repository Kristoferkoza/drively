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
import { Radio, RadioGroup } from '@/components/ui/radio';
import { Switch } from '@/components/ui/switch';

import { cn } from '@/lib/cn';
import {
    DATA_SCOPE_LABELS,
    getPermissionLabel,
    type DataScope,
    type PermissionKey,
    type WorkPermissions,
} from '@/lib/work-permissions';
import { safeGet } from '@/utils/safeGet';

import type { SchoolBranches } from '../../szkola/lib/branches/schemas';
import { updateStaffAccessAction } from '../lib/permissionActions';
import type { PermissionCatalog, PermissionGroup } from '../lib/types';

interface StaffAccessCardProps {
    branches: SchoolBranches;
    branchUuids: string[];
    schoolSlug: string;
    staffUuid: string;
    permissions: WorkPermissions;
    dataScope: DataScope;
    catalog: PermissionCatalog;
    canEdit: boolean;
    isSelf: boolean;
}

/**
 * The catalog arrives as plain strings, because the backend owns which keys
 * exist and Zod validates the payload's shape rather than its vocabulary. This
 * is the single place that narrows a catalog key to a permission key; an
 * unknown one reads as false through `safeGet`, never as granted.
 */
const held = (permissions: WorkPermissions, key: string) =>
    safeGet(permissions, key as PermissionKey) === true;

type PairLevel = 'none' | 'view' | 'manage';

const PAIR_LEVELS: { value: PairLevel; label: string }[] = [
    { value: 'none', label: 'Brak' },
    { value: 'view', label: 'Podgląd' },
    { value: 'manage', label: 'Zarządzanie' },
];

/**
 * Narrowest first, so the least-privilege option reads first.
 *
 * A list of triples rather than two lookup maps: both the label and the hint
 * would otherwise be read by a variable index, which the linter cannot prove
 * safe and is right to flag on anything that is not a literal.
 */
const SCOPES: readonly [DataScope, string, string][] = [
    [
        'own',
        DATA_SCOPE_LABELS.own,
        'Widzi kursantów, których prowadzi, i własne jazdy.',
    ],
    [
        'branches',
        DATA_SCOPE_LABELS.branches,
        'Widzi rekordy przypisanych oddziałów oraz swoje własne.',
    ],
    [
        'school',
        DATA_SCOPE_LABELS.school,
        'Widzi wszystkie rekordy szkoły, niezależnie od oddziału.',
    ],
];

const scopeLabel = (scope: DataScope) =>
    SCOPES.find(([value]) => value === scope)?.[1] ?? '';

/** Which of the three states a pair of keys currently spells out. */
const levelOf = (
    permissions: WorkPermissions,
    viewKey: string,
    manageKey: string,
): PairLevel => {
    if (held(permissions, manageKey)) return 'manage';
    if (held(permissions, viewKey)) return 'view';
    return 'none';
};

/**
 * Managing implies viewing, so the pair is written as one decision.
 *
 * The backend closes the same invariant on write; doing it here as well keeps
 * the control honest between clicking and saving rather than letting the screen
 * show a state the server would quietly rewrite.
 */
const applyLevel = (
    permissions: WorkPermissions,
    viewKey: string,
    manageKey: string,
    level: PairLevel,
): WorkPermissions => ({
    ...permissions,
    [viewKey]: level !== 'none',
    [manageKey]: level === 'manage',
});

const groupKeys = (group: PermissionGroup) => [
    ...group.pairs.flatMap((pair) => [pair.viewKey, pair.manageKey]),
    ...group.flags.map((flag) => flag.key),
];

const groupCounts = (permissions: WorkPermissions, group: PermissionGroup) => {
    const set =
        group.pairs.filter(
            (pair) =>
                levelOf(permissions, pair.viewKey, pair.manageKey) !== 'none',
        ).length +
        group.flags.filter((flag) => held(permissions, flag.key)).length;
    return { set, total: group.pairs.length + group.flags.length };
};

export const StaffAccessCard = ({
    schoolSlug,
    staffUuid,
    permissions,
    dataScope,
    catalog,
    branches,
    branchUuids,
    canEdit,
    isSelf,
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
            );
            if (result.success) toast.success(result.message);
            else
                toast.error(result.message ?? 'Nie udało się zapisać dostępu.');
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
                    <Badge variant="secondary">{scopeLabel(dataScope)}</Badge>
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
            <CardHeader>
                <CardTitle>Dostęp</CardTitle>
                <CardDescription>
                    Zmiana obowiązuje od razu i zostaje w historii członkostwa.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <section className="space-y-2">
                    <h3 className="text-muted-foreground text-xs font-bold tracking-wide uppercase">
                        Czyje dane widzi
                    </h3>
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
                                    'flex cursor-pointer items-start gap-3 rounded-lg border p-3 font-normal',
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
                            {branches
                                .filter((branch) => branch.isActive)
                                .map((branch) => (
                                    <div
                                        key={branch.uuid}
                                        className="flex items-center justify-between gap-3"
                                    >
                                        <Label
                                            htmlFor={`branch-${branch.uuid}`}
                                            className="text-sm font-normal"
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
                                                        ? [
                                                              ...current,
                                                              branch.uuid,
                                                          ]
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
                    <h3 className="text-muted-foreground text-xs font-bold tracking-wide uppercase">
                        Co może robić
                    </h3>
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
                                                                    'px-3 py-1 text-xs',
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
                                                className="text-sm font-normal"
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

                                    {/* Access this group grants through a key
                                        from another one. Shown, not hidden: the
                                        control above would otherwise read as
                                        the whole truth about this area. */}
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

                <Button
                    type="button"
                    icon={Save}
                    disabled={!dirty || saving}
                    onClick={handleSave}
                >
                    Zapisz zmiany
                </Button>
            </CardContent>
        </Card>
    );
};
