import { useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';

import { Building2, Check, ChevronsUpDown } from 'lucide-react-native';

import { Card, Heading, Text } from '@/components/ui';
import { useActiveSchool } from '@/features/memberships/ActiveSchoolProvider';
import { useThemeColors } from '@/theme/useThemeColors';

// The active-school header for the school-work hub. With a single membership it
// is a plain title; with several it becomes a picker (tap -> modal list) so a
// multi-school employee can switch the active school. The selection is persisted
// by the provider.
export function SchoolSwitcher() {
    const { memberships, activeSchool, setActiveSchool } = useActiveSchool();
    const [open, setOpen] = useState(false);
    const colors = useThemeColors();

    if (!activeSchool) return null;

    const canSwitch = memberships.length > 1;

    const header = (
        <View className="flex-row items-center gap-3">
            <View className="flex-1 gap-1">
                <Heading>{activeSchool.schoolName}</Heading>
                <Text className="text-muted-foreground">
                    {activeSchool.city}
                </Text>
            </View>
            {canSwitch ? (
                <ChevronsUpDown size={20} color={colors['muted-foreground']} />
            ) : null}
        </View>
    );

    if (!canSwitch) return header;

    const choose = (uuid: string) => {
        setActiveSchool(uuid);
        setOpen(false);
    };

    return (
        <>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel="Zmień szkołę"
                onPress={() => setOpen(true)}
                className="active:opacity-80"
            >
                {header}
            </Pressable>

            <Modal
                visible={open}
                transparent
                animationType="fade"
                onRequestClose={() => setOpen(false)}
            >
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Zamknij wybór szkoły"
                    onPress={() => setOpen(false)}
                    className="flex-1 justify-end bg-black/40"
                >
                    {/* Stop the backdrop press from closing when tapping the
                        sheet. `accessible={false}` keeps it out of the
                        accessibility tree: as an element it has no label and no
                        purpose, and VoiceOver activating it collapsed the whole
                        sheet. Its children stay reachable. */}
                    <Pressable
                        accessible={false}
                        onPress={() => {}}
                        className="w-full"
                    >
                        <Card className="gap-2 rounded-b-none">
                            <Text weight="bold" className="pb-1">
                                Wybierz szkołę
                            </Text>
                            <ScrollView
                                className="max-h-96"
                                showsVerticalScrollIndicator={false}
                            >
                                {memberships.map((school) => {
                                    const isActive =
                                        school.uuid === activeSchool.uuid;
                                    return (
                                        <Pressable
                                            key={school.uuid}
                                            accessibilityRole="button"
                                            accessibilityLabel={
                                                school.schoolName
                                            }
                                            accessibilityState={{
                                                selected: isActive,
                                            }}
                                            onPress={() => choose(school.uuid)}
                                            className="flex-row items-center gap-3 rounded-lg px-1 py-3 active:opacity-70"
                                        >
                                            <View className="h-10 w-10 items-center justify-center rounded-full bg-muted">
                                                <Building2
                                                    size={20}
                                                    color={colors.primary}
                                                />
                                            </View>
                                            <View className="flex-1 gap-0.5">
                                                <Text weight="bold">
                                                    {school.schoolName}
                                                </Text>
                                                <Text className="text-sm text-muted-foreground">
                                                    {school.city}
                                                </Text>
                                            </View>
                                            {isActive ? (
                                                <Check
                                                    size={20}
                                                    color={colors.primary}
                                                />
                                            ) : null}
                                        </Pressable>
                                    );
                                })}
                            </ScrollView>
                        </Card>
                    </Pressable>
                </Pressable>
            </Modal>
        </>
    );
}
