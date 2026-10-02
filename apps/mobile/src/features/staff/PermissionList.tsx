import { type Dispatch, type SetStateAction } from 'react';
import { View, type TextStyle } from 'react-native';

import { KeyRound } from 'lucide-react-native';

import { Checkbox, Label, SegmentedControl, Text } from '@/components/ui';
import { cn } from '@/lib/cn';
import { type WorkPermissions } from '@/lib/permissions/workPermissions';
import { useThemeColors } from '@/theme/useThemeColors';

import { type PermissionCatalog, type PermissionGroup } from './api';
import {
    applyLevel,
    grantedIn,
    held,
    levelOf,
    sizeOf,
    type PairLevel,
} from './permissionLevels';

/** Counters are compared down a column, not read (DESIGN.md section 5). */
const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

type Implication = PermissionCatalog['implications'][number];

const PAIR_LEVELS: { value: PairLevel; label: string }[] = [
    { value: 'none', label: 'Brak' },
    { value: 'view', label: 'Podgląd' },
    { value: 'manage', label: 'Zarządzanie' },
];

// A hairline list rather than a stack of blocks. It opens with what the group amounts
// to, so the count is read once instead of tallied off eight controls, and every row
// closes with its own hairline, so no index has to know it is the last.
export function PermissionList({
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
                        {/* Granted keys carry the weight,
                            so colour is not the only signal. */}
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

            {/* Access granted through another group's key, on its own surface and label,
                so it reads as a statement, not a forgotten setting. */}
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
