import { useState } from 'react';
import { View, type TextStyle } from 'react-native';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
    Button,
    Checkbox,
    FormError,
    Group,
    Label,
    QueryState,
    Row,
    SegmentedControl,
    Tabs,
    Text,
} from '@/components/ui';
import { apiErrorMessage } from '@/lib/api/errorMessage';
import {
    DATA_SCOPE_LABELS,
    WORK_PERMISSION_KEYS,
    type DataScope,
    type WorkPermissions,
} from '@/lib/permissions/workPermissions';
import { keys } from '@/lib/query/keys';

import { PermissionList } from './PermissionList';
import {
    fetchPermissionCatalog,
    saveStaffAccess,
    type StaffDetail,
} from './api';
import { grantedIn, held, sizeOf } from './permissionLevels';

/** Narrowest first, and triples rather than a lookup map, so nothing is indexed by a variable. */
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

/** Order-insensitive: the picker appends in tap order, the server does not. */
const sameBranches = (a: string[], b: string[]) =>
    a.length === b.length && a.every((uuid) => b.includes(uuid));

// The count of what is granted stands at the top, because the question somebody
// opens this for is how much this person can do. Scope leads, since it multiplies
// every permission under it. The grouping comes from the backend.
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
        queryKey: keys.staff.permissionCatalog(member.schoolUuid),
        queryFn: () => fetchPermissionCatalog(member.schoolUuid),
        enabled: canManage && !isSelf,
    });

    const save = useMutation({
        mutationFn: () =>
            saveStaffAccess(member.schoolUuid, member.uuid, {
                permissions: draft,
                dataScope: scope,
                branchUuids,
                expectedUpdatedAt: member.updatedAt,
            }),
        onSuccess: () => {
            setError(null);
            void queryClient.invalidateQueries({ queryKey: keys.staff.all });
            void queryClient.invalidateQueries({
                queryKey: keys.staff.member(member.schoolUuid, member.uuid),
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
            // Read-only access is data, so it is a row group like the others, not a
            // card holding a single badge. The negative margin cancels the screen's
            // own top padding, so the group lands level with its neighbours.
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

                {/* An empty list at this scope means no branch, not every one, so the choice is made here;
                    the rule on the left ties the picker to its option. */}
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
                            <FormError>
                                Bez wybranego oddziału ta osoba nie zobaczy
                                żadnych danych.
                            </FormError>
                        )}
                    </View>
                )}
            </View>

            <View className="gap-2">
                <Label>Co może robić</Label>

                {/* The shared gate, with a retry, rather than two one-sentence cards
                    of different heights that made the panel jump. */}
                <QueryState
                    // `isLoading`, never `isPending`. This query is disabled for a
                    // member who may not manage access, and a disabled query stays
                    // pending forever in TanStack v5: the skeleton never resolves.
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
                                panel, which is navigation, not filtering. */}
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
                {error && <FormError>{error}</FormError>}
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
