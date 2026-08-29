import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { Badge, Button, Card, Checkbox, Chip, HScroll } from '@/components/ui';
import { Heading, Text } from '@/components/ui/Text';
import { apiErrorMessage } from '@/lib/api/errorMessage';
import {
    DATA_SCOPE_LABELS,
    type DataScope,
    type WorkPermissionKey,
    type WorkPermissions,
} from '@/lib/permissions/workPermissions';

import {
    fetchPermissionCatalog,
    saveStaffAccess,
    type PermissionGroup,
    type StaffDetail,
} from './api';

type PairLevel = 'none' | 'view' | 'manage';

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

const groupCount = (permissions: WorkPermissions, group: PermissionGroup) => {
    const set =
        group.pairs.filter(
            (pair) =>
                levelOf(permissions, pair.viewKey, pair.manageKey) !== 'none',
        ).length +
        group.flags.filter((flag) => held(permissions, flag.key)).length;
    return `${set} z ${group.pairs.length + group.flags.length}`;
};

/**
 * A staff member's access, edited on the phone.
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

    const groups = catalog.data?.groups ?? [];
    const branches = catalog.data?.branches ?? [];
    const group = groups[activeGroup];
    const implications = (catalog.data?.implications ?? []).filter(
        (item) => held(draft, item.when) && item.group === group?.key,
    );

    if (!canManage || isSelf) {
        return (
            <View className="gap-3">
                <Heading className="text-section">Dostęp</Heading>
                <Card className="gap-2">
                    <Badge variant="secondary">
                        {scopeLabel(member.dataScope)}
                    </Badge>
                    {isSelf && (
                        <Text className="text-dense text-muted-foreground">
                            Własnego dostępu nie zmienia się tutaj, zrobi to
                            inna osoba zarządzająca kadrą.
                        </Text>
                    )}
                </Card>
            </View>
        );
    }

    return (
        <View className="gap-3">
            <Heading className="text-section">Dostęp</Heading>

            <Card className="gap-3">
                <Text className="text-dense font-bold">Czyje dane widzi</Text>
                <View className="flex-row flex-wrap gap-2">
                    {SCOPES.map(([value, label]) => (
                        <Chip
                            key={value}
                            label={label}
                            selected={scope === value}
                            onPress={() => setScope(value)}
                        />
                    ))}
                </View>

                {/* An empty list at this scope means no branch at all, not
                    every branch, so the choice has to be here rather than on
                    another screen. */}
                {scope === 'branches' && (
                    <View className="gap-1 pt-1">
                        <Text className="text-dense">Które oddziały</Text>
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
                        {branches.length === 0 && (
                            <Text className="text-dense text-muted-foreground">
                                Szkoła nie ma jeszcze oddziałów. Dodaj je w
                                ustawieniach szkoły.
                            </Text>
                        )}
                        {branches.length > 0 && branchUuids.length === 0 && (
                            <Text className="text-dense text-destructive">
                                Bez wybranego oddziału ta osoba nie zobaczy
                                żadnych danych.
                            </Text>
                        )}
                    </View>
                )}
            </Card>

            {catalog.isPending && (
                <Card>
                    <Text className="text-dense text-muted-foreground">
                        Wczytuję listę uprawnień…
                    </Text>
                </Card>
            )}

            {catalog.isError && (
                <Card>
                    <Text className="text-dense text-destructive">
                        Nie udało się wczytać listy uprawnień.
                    </Text>
                </Card>
            )}

            {group && (
                <>
                    {/* HScroll rather than a bare ScrollView: this row is what
                        got cut mid-word at the screen edge with nothing saying
                        it scrolled. */}
                    <HScroll contentClassName="gap-2">
                        {groups.map((item, index) => (
                            <Chip
                                key={item.key}
                                label={item.label}
                                selected={index === activeGroup}
                                onPress={() => setActiveGroup(index)}
                            />
                        ))}
                    </HScroll>

                    <Card className="gap-3">
                        <View className="flex-row items-center justify-between">
                            <Text className="text-dense font-bold">
                                {group.label}
                            </Text>
                            <Text className="text-caption text-muted-foreground">
                                {groupCount(draft, group)}
                            </Text>
                        </View>

                        {group.pairs.map((pair) => {
                            const level = levelOf(
                                draft,
                                pair.viewKey,
                                pair.manageKey,
                            );
                            return (
                                <View key={pair.key} className="gap-1.5">
                                    <Text className="text-dense">
                                        {pair.label}
                                    </Text>
                                    <View className="flex-row gap-2">
                                        {PAIR_LEVELS.map((option) => (
                                            <Chip
                                                key={option.value}
                                                label={option.label}
                                                selected={
                                                    level === option.value
                                                }
                                                accessibilityLabel={
                                                    pair.label +
                                                    ': ' +
                                                    option.label
                                                }
                                                className="flex-1"
                                                onPress={() =>
                                                    setDraft((current) =>
                                                        applyLevel(
                                                            current,
                                                            pair.viewKey,
                                                            pair.manageKey,
                                                            option.value,
                                                        ),
                                                    )
                                                }
                                            />
                                        ))}
                                    </View>
                                </View>
                            );
                        })}

                        {group.flags.map((flag) => (
                            <Checkbox
                                key={flag.key}
                                label={flag.label}
                                checked={held(draft, flag.key)}
                                onChange={(value) =>
                                    setDraft((current) => ({
                                        ...current,
                                        [flag.key]: value,
                                    }))
                                }
                            />
                        ))}

                        {/* Access this group gets through a key from another
                            one. Shown so the controls above cannot read as the
                            whole truth about this area. */}
                        {implications.map((item) => (
                            <View
                                key={`${item.when}-${item.label}`}
                                className="gap-0.5"
                            >
                                <Text className="text-dense text-muted-foreground">
                                    {item.label}
                                </Text>
                                <Text className="text-caption text-muted-foreground">
                                    przyznane przez „{item.via}”
                                </Text>
                            </View>
                        ))}
                    </Card>
                </>
            )}

            {error && (
                <Text className="text-dense text-destructive">{error}</Text>
            )}

            <Button
                disabled={save.isPending || !catalog.data}
                onPress={() => save.mutate()}
            >
                Zapisz dostęp
            </Button>
        </View>
    );
}
