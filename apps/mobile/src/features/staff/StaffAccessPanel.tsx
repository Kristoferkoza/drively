import { useState } from 'react';
import { View } from 'react-native';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { Badge, Button, Card, Heading, Text } from '@/components/ui';
import { apiErrorMessage } from '@/lib/api/errorMessage';

import { ACCESS_LEVEL_LABELS, describeAccess } from './access';
import { setStaffPreset, type StaffDetail } from './api';

// The roles an admin hands out. Keys mirror the backend registry
// (WORK_PERMISSION_PRESETS); the maps behind them stay there, so this list holds
// only what a person reads. A drifted key is a 400 from the ChoiceField, not a
// silent wrong grant.
//
// Ordered by increasing access, so least privilege is the first option read.
// Descriptions name the limit rather than the grant: the reason to read one
// before tapping is to notice what the role does NOT reach.
const PRESETS: readonly { key: string; label: string; limit: string }[] = [
    {
        key: 'INSTRUCTOR',
        label: 'Instruktor',
        limit: 'Własne jazdy i dokumentacja. Bez danych szkoły.',
    },
    {
        key: 'OFFICE',
        label: 'Sekretariat',
        limit: 'Zapisy, dokumenty, egzaminy. Bez finansów i uprawnień.',
    },
    {
        key: 'OWNER',
        label: 'Pełny dostęp',
        limit: 'Wszystko, w tym finanse i nadawanie uprawnień.',
    },
];

/**
 * What a staff member reaches, and the one action worth doing from a phone.
 *
 * The panel edits 35 checkboxes. That is a desk job, and a phone version of it
 * would be a worse desk job. The realistic phone action is the whole role at
 * once: "make this person an instructor". The preset name is what goes over the
 * wire, so the backend resolves the map and the phone never carries a copy.
 *
 * Two refusals are the backend's and are honoured here by not offering the
 * action: nobody edits their own permissions, and nobody grants more than they
 * hold. The second is still enforced server-side, because a hidden button is not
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
    const [applied, setApplied] = useState<string | null>(null);

    const apply = useMutation({
        mutationFn: (preset: string) =>
            setStaffPreset(member.schoolUuid, member.uuid, preset),
        onSuccess: (_data, preset) => {
            setError(null);
            setApplied(preset);
            void queryClient.invalidateQueries({ queryKey: ['school-staff'] });
            void queryClient.invalidateQueries({
                queryKey: ['staff-member', member.uuid],
            });
        },
        onError: (cause) => {
            setApplied(null);
            setError(
                apiErrorMessage(cause, {
                    fallback:
                        'Nie udało się zmienić dostępu pracownika. Spróbuj ponownie.',
                }),
            );
        },
    });

    const areas = describeAccess(member.permissions);

    return (
        <View className="gap-3">
            <Heading className="text-lg">Dostęp</Heading>

            <Card className="gap-2">
                {areas.map((area) => (
                    <View
                        key={area.label}
                        className="flex-row items-center justify-between gap-3"
                    >
                        <Text className="text-sm text-muted-foreground">
                            {area.label}
                        </Text>
                        {area.level === 'none' ? (
                            <Text className="text-sm text-muted-foreground">
                                {ACCESS_LEVEL_LABELS.none}
                            </Text>
                        ) : (
                            <Badge
                                variant={
                                    area.level === 'manage'
                                        ? 'success'
                                        : 'secondary'
                                }
                            >
                                {ACCESS_LEVEL_LABELS[area.level]}
                            </Badge>
                        )}
                    </View>
                ))}
            </Card>

            {isSelf ? (
                <Text className="text-xs text-muted-foreground">
                    Własnych uprawnień nie zmienia się samemu — o zmianę poproś
                    inną osobę z dostępem do kadry.
                </Text>
            ) : null}

            {canManage && !isSelf ? (
                <View className="gap-3">
                    <Text className="text-sm">
                        Nadaj rolę. Zastępuje cały dotychczasowy dostęp tej
                        osoby, także to, co miała nadane pojedynczo.
                    </Text>

                    {PRESETS.map((preset) => (
                        <Card key={preset.key} className="gap-2">
                            <Text weight="bold">{preset.label}</Text>
                            <Text className="text-xs text-muted-foreground">
                                {preset.limit}
                            </Text>
                            <Button
                                variant="secondary"
                                loading={
                                    apply.isPending &&
                                    apply.variables === preset.key
                                }
                                disabled={apply.isPending}
                                onPress={() => apply.mutate(preset.key)}
                            >
                                {`Nadaj: ${preset.label}`}
                            </Button>
                        </Card>
                    ))}

                    {error ? (
                        <Text
                            className="text-sm text-destructive"
                            accessibilityRole="alert"
                        >
                            {error}
                        </Text>
                    ) : null}
                    {applied ? (
                        <Text
                            className="text-sm text-success"
                            accessibilityLiveRegion="polite"
                        >
                            Rolę nadano.
                        </Text>
                    ) : null}

                    <Text className="text-xs text-muted-foreground">
                        Pojedyncze uprawnienia poza rolą ustawia się w panelu na
                        komputerze.
                    </Text>
                </View>
            ) : null}
        </View>
    );
}
