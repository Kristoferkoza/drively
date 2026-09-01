import { useState, type Dispatch, type SetStateAction } from 'react';
import { View, type TextStyle } from 'react-native';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound } from 'lucide-react-native';

import {
    Button,
    Checkbox,
    Group,
    Label,
    QueryState,
    Row,
    SegmentedControl,
    Tabs,
    Text,
} from '@/components/ui';
import { apiErrorMessage } from '@/lib/api/errorMessage';
import { cn } from '@/lib/cn';
import {
    DATA_SCOPE_LABELS,
    WORK_PERMISSION_KEYS,
    type DataScope,
    type WorkPermissionKey,
    type WorkPermissions,
} from '@/lib/permissions/workPermissions';
import { useThemeColors } from '@/theme/useThemeColors';

import {
    fetchPermissionCatalog,
    saveStaffAccess,
    type PermissionCatalog,
    type PermissionGroup,
    type StaffDetail,
} from './api';

type PairLevel = 'none' | 'view' | 'manage';

type Implication = PermissionCatalog['implications'][number];

const PAIR_LEVELS: { value: PairLevel; label: string }[] = [
    { value: 'none', label: 'Brak' },
    { value: 'view', label: 'Podgląd' },
    { value: 'manage', label: 'Zarządzanie' },
];

/**
 * Narrowest first, so the least-privilege option reads first. Triples rather
 * than a lookup map, so nothing is indexed by a variable.
 */
const SCOPES: readonly [DataScope, string][] = [
    ['own', DATA_SCOPE_LABELS.own],
    ['branches', DATA_SCOPE_LABELS.branches],
    ['school', DATA_SCOPE_LABELS.school],
];

const SCOPE_OPTIONS = SCOPES.map(([value, label]) => ({ value, label }));

/** Counters are compared down a column, not read (DESIGN.md section 5). */
const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

const scopeLabel = (scope: DataScope) =>
    SCOPES.find(([value]) => value === scope)?.[1] ?? '';

const held = (permissions: WorkPermissions, key: string) =>
    permissions[key as WorkPermissionKey] === true;

const levelOf = (
    permissions: WorkPermissions,
    viewKey: string,
    manageKey: string,
): PairLevel => {
    if (held(permissions, manageKey)) return 'manage';
    if (held(permissions, viewKey)) return 'view';
    return 'none';
};

/** Managing implies viewing, so the pair is one decision, as on the backend. */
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

const sizeOf = (group: PermissionGroup) =>
    group.pairs.length + group.flags.length;

const grantedIn = (permissions: WorkPermissions, group: PermissionGroup) =>
    group.pairs.filter(
        (pair) => levelOf(permissions, pair.viewKey, pair.manageKey) !== 'none',
    ).length + group.flags.filter((flag) => held(permissions, flag.key)).length;

/** Order-insensitive: the picker appends in tap order, the server does not. */
const sameBranches = (a: string[], b: string[]) =>
    a.length === b.length && a.every((uuid) => b.includes(uuid));

/**
 * A staff member's access, edited on the phone.
 *
 * The question somebody opens this for is "how much can this person do here",
 * so the count of what is actually granted stands at the top in the panel's
 * largest type and everything below it is quieter. The rest is two questions in
 * the order they matter: whose records this person touches, then what they may
 * do with them. Scope leads because it multiplies every permission under it.
 *
 * Full parity with the panel, laid out for a small screen: one tab per group
 * rather than one long scroll, and the same three-state control for a pair of
 * view/manage keys, so "edit without read" is not expressible here either.
 *
 * The grouping comes from the backend, so the phone carries no copy of the
 * policy. Two refusals stay the backend's and are honoured by not offering the
 * action: nobody edits their own access, and nobody grants more than they hold.
 * The second is still enforced server-side, because a hidden control is not
 * authorization.
 */
export function StaffAccessPanel({
    member,
    canManage,
    isSelf,
}: {
    member: StaffDetail;
    canManage: boolean;
    isSelf: boolean;
}) {
    const queryClient = useQueryClient();
    const [error, setError] = useState<string | null>(null);
    const [draft, setDraft] = useState<WorkPermissions>(member.permissions);
    const [scope, setScope] = useState<DataScope>(member.dataScope);
    const [branchUuids, setBranchUuids] = useState<string[]>(
        member.branchUuids,
    );
    const [activeGroup, setActiveGroup] = useState(0);

    const catalog = useQuery({
        queryKey: ['permission-catalog', member.schoolUuid],
        queryFn: () => fetchPermissionCatalog(member.schoolUuid),
        enabled: canManage && !isSelf,
    });

    const save = useMutation({
        mutationFn: () =>
            saveStaffAccess(member.schoolUuid, member.uuid, {
                permissions: draft,
                dataScope: scope,
                branchUuids,
            }),
        onSuccess: () => {
            setError(null);
            void queryClient.invalidateQueries({ queryKey: ['school-staff'] });
            void queryClient.invalidateQueries({
                queryKey: ['staff-member', member.uuid],
            });
        },
        onError: (cause) => {
            setError(
                apiErrorMessage(cause, {
                    fallback:
                        'Nie udało się zapisać dostępu pracownika. Spróbuj ponownie.',
                }),
            );
        },
    });

    if (!canManage || isSelf) {
        return (
            // Read-only access is data, so it is a row group like the ones
            // above it on this screen, not a card holding a single badge. The
            // negative margin cancels the screen's own top padding, so the
            // group's `mt-5` lands it the same 20 dp below its neighbour as
            // every other group on the profile.
            <View className="-mt-5">
                <Group title="Dostęp" className="-mx-5">
                    <Row
                        label="Czyje dane widzi"
                        value={scopeLabel(member.dataScope)}
                        last
                    />
                </Group>
                {isSelf && (
                    <Text className="pt-2 text-caption text-muted-foreground">
                        Własnego dostępu nie zmienia się tutaj, zrobi to inna
                        osoba zarządzająca kadrą.
                    </Text>
                )}
            </View>
        );
    }

    const groups = catalog.data?.groups ?? [];
    const branches = catalog.data?.branches ?? [];
    const group = groups[activeGroup];
    const implications = (catalog.data?.implications ?? []).filter(
        (item) => held(draft, item.when) && item.group === group?.key,
    );

    const granted = groups.reduce(
        (total, item) => total + grantedIn(draft, item),
        0,
    );
    const offered = groups.reduce((total, item) => total + sizeOf(item), 0);

    // The counter at the top reads the draft, not what is stored, so the panel
    // has to say when the two differ. It doubles as the confirmation this form
    // never had: the line goes away once the refreshed profile arrives.
    const unsaved =
        scope !== member.dataScope ||
        WORK_PERMISSION_KEYS.some(
            (key) => draft[key] !== member.permissions[key],
        ) ||
        (scope === 'branches' &&
            !sameBranches(branchUuids, member.branchUuids));

    return (
        <View className="gap-6">
            {/* The answer first, and only once the catalog can supply the
                denominator: a fraction over zero answers nothing. */}
            <View className="gap-1">
                <Label>Dostęp</Label>
                {catalog.data && (
                    <Text
                        weight="bold"
                        className="text-section"
                        style={TABULAR}
                    >
                        {`${granted} z ${offered} uprawnień`}
                    </Text>
                )}
            </View>

            <View className="gap-2">
                <Label>Czyje dane widzi</Label>
                <SegmentedControl
                    options={SCOPE_OPTIONS}
                    value={scope}
                    onChange={setScope}
                />

                {/* An empty list at this scope means no branch at all, not
                    every branch, so the choice has to be here rather than on
                    another screen. The rule down the left ties the picker to
                    the option above it without spending a box on it. */}
                {scope === 'branches' && (
                    <View className="mt-1 gap-1 border-l border-border pl-4">
                        <Label>Które oddziały</Label>
                        {branches.map((branch) => (
                            <Checkbox
                                key={branch.uuid}
                                label={branch.name}
                                checked={branchUuids.includes(branch.uuid)}
                                onChange={(value) =>
                                    setBranchUuids((current) =>
                                        value
                                            ? [...current, branch.uuid]
                                            : current.filter(
                                                  (uuid) =>
                                                      uuid !== branch.uuid,
                                              ),
                                    )
                                }
                            />
                        ))}
                        {/* Only once the catalog has answered. While it is in
                            flight an empty list is not yet a fact about the
                            school, and this sentence claimed that it was. */}
                        {catalog.data && branches.length === 0 && (
                            <Text className="text-dense text-muted-foreground">
                                Szkoła nie ma jeszcze oddziałów. Dodaj je w
                                ustawieniach szkoły.
                            </Text>
                        )}
                        {branches.length > 0 && branchUuids.length === 0 && (
                            <Text
                                accessibilityRole="alert"
                                className="text-dense text-destructive"
                            >
                                Bez wybranego oddziału ta osoba nie zobaczy
                                żadnych danych.
                            </Text>
                        )}
                    </View>
                )}
            </View>

            <View className="gap-2">
                <Label>Co może robić</Label>

                {/* The shared gate, not two one-line cards. A card holding one
                    sentence is a row in a costume, and swapping one bordered
                    box for another of a different height made the panel jump.
                    Retry is new: a failed catalog had no way back. */}
                <QueryState
                    // `isLoading`, never `isPending`. This query is disabled
                    // for a member who may not manage access and for your own
                    // profile, and a disabled query stays `isPending` forever
                    // in TanStack v5: the panel would show a skeleton that
                    // never resolves to anybody who cannot edit it.
                    isLoading={catalog.isLoading}
                    isError={catalog.isError}
                    onRetry={catalog.refetch}
                    errorText="Nie udało się wczytać listy uprawnień."
                    loadingLabel="Wczytuję listę uprawnień"
                    skeleton="list"
                >
                    {groups.length === 0 ? (
                        <Text className="text-dense text-muted-foreground">
                            Nie ma tu żadnych uprawnień do przypisania.
                        </Text>
                    ) : (
                        // Edge to edge, like the row groups above it on this
                        // screen: the tab strip and the list it governs are one
                        // surface, not two boxes floating inside the gutter.
                        <View className="-mx-5">
                            {/* Tabs, not chips: picking one swaps the whole
                                panel below, which is navigation rather than
                                filtering, and a pill sitting above a card reads
                                as a tag on it. */}
                            <Tabs
                                options={groups.map((item, index) => ({
                                    value: String(index),
                                    label: item.label,
                                }))}
                                value={String(activeGroup)}
                                onChange={(next) =>
                                    setActiveGroup(Number(next))
                                }
                            />

                            {group && (
                                <PermissionList
                                    group={group}
                                    draft={draft}
                                    setDraft={setDraft}
                                    implications={implications}
                                />
                            )}
                        </View>
                    )}
                </QueryState>
            </View>

            <View className="gap-2">
                {error && (
                    <Text
                        accessibilityRole="alert"
                        className="text-dense text-destructive"
                    >
                        {error}
                    </Text>
                )}
                {unsaved && (
                    <Text className="text-caption text-muted-foreground">
                        Zmiany nie są jeszcze zapisane.
                    </Text>
                )}
                <Button
                    disabled={!catalog.data}
                    loading={save.isPending}
                    onPress={() => save.mutate()}
                >
                    Zapisz dostęp
                </Button>
            </View>
        </View>
    );
}

/**
 * One group of the catalog, as a hairline list rather than a stack of blocks.
 *
 * The list opens with what the group amounts to, so the count is read once
 * instead of being tallied off eight controls, and every row closes with its
 * own hairline, which means the last one draws the bottom edge and no index has
 * to know that it is last.
 */
function PermissionList({
    group,
    draft,
    setDraft,
    implications,
}: {
    group: PermissionGroup;
    draft: WorkPermissions;
    setDraft: Dispatch<SetStateAction<WorkPermissions>>;
    implications: Implication[];
}) {
    const colors = useThemeColors();

    return (
        <View className="bg-card">
            <View className="flex-row items-center justify-between border-b border-border px-5 py-2.5">
                <Label>Nadane</Label>
                <Text weight="bold" className="text-dense" style={TABULAR}>
                    {`${grantedIn(draft, group)} z ${sizeOf(group)}`}
                </Text>
            </View>

            {group.pairs.map((pair) => {
                const level = levelOf(draft, pair.viewKey, pair.manageKey);
                const on = level !== 'none';
                return (
                    <View
                        key={pair.key}
                        className="gap-2 border-b border-border px-5 py-3"
                    >
                        {/* What was granted carries the weight. Eight labels of
                            one weight hide which of eight decisions was made,
                            and weight next to colour keeps colour from being
                            the only thing saying so. */}
                        <Text
                            weight={on ? 'bold' : 'regular'}
                            className={cn(
                                'text-dense',
                                !on && 'text-muted-foreground',
                            )}
                        >
                            {pair.label}
                        </Text>
                        <SegmentedControl
                            options={PAIR_LEVELS}
                            value={level}
                            onChange={(next) =>
                                setDraft((current) =>
                                    applyLevel(
                                        current,
                                        pair.viewKey,
                                        pair.manageKey,
                                        next,
                                    ),
                                )
                            }
                        />
                    </View>
                );
            })}

            {group.flags.map((flag) => (
                <View
                    key={flag.key}
                    className="border-b border-border px-5 py-1"
                >
                    <Checkbox
                        label={flag.label}
                        checked={held(draft, flag.key)}
                        onChange={(value) =>
                            setDraft((current) => ({
                                ...current,
                                [flag.key]: value,
                            }))
                        }
                    />
                </View>
            ))}

            {/* Access this group gets through a key from another one. On its
                own surface, under its own label, so it reads as a statement
                about the list rather than as a setting somebody forgot to
                make: it is the one thing here nobody can tap. */}
            {implications.length > 0 && (
                <View className="gap-2 border-b border-border bg-muted px-5 py-3">
                    <View className="flex-row items-center gap-1.5">
                        <KeyRound
                            size={14}
                            color={colors['muted-foreground']}
                        />
                        <Label>Wynika z innego uprawnienia</Label>
                    </View>
                    {implications.map((item) => (
                        <View
                            key={`${item.when}-${item.label}`}
                            className="gap-0.5"
                        >
                            <Text className="text-dense">{item.label}</Text>
                            <Text className="text-caption text-muted-foreground">
                                {`przyznane przez „${item.via}”`}
                            </Text>
                        </View>
                    ))}
                </View>
            )}
        </View>
    );
}
