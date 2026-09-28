import { useState } from 'react';
import { Modal, Pressable, Switch, View } from 'react-native';

import { Info } from 'lucide-react-native';

import { Button, Card, Text } from '@/components/ui';
import { useThemeColors } from '@/theme/useThemeColors';

function acceleratedExamExplanation(canUseAcceleratedExam: boolean): string[] {
    return [
        'Odpowiedź zaznaczysz od razu, bez osobnej fazy czytania pytania. Czas na pytanie jest ten sam, a wynik liczy się tak samo.',
        'Taki egzamin nie odwzorowuje jednak fazy czytania z prawdziwego egzaminu.',
        ...(canUseAcceleratedExam
            ? []
            : ['Dostępne z pełnym dostępem od szkoły jazdy.']),
    ];
}

// The app has no tooltip, so the explanation opens in a sheet from the "i".
export function AcceleratedExamToggle({
    value,
    canUseAcceleratedExam,
    onChange,
}: {
    value: boolean;
    canUseAcceleratedExam: boolean;
    onChange: (next: boolean) => void;
}) {
    const colors = useThemeColors();
    const [open, setOpen] = useState(false);

    return (
        <View className="min-h-[44px] flex-row items-center gap-3">
            <Text className="flex-1">Tryb przyspieszony</Text>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel="Czym jest tryb przyspieszony?"
                onPress={() => setOpen(true)}
                hitSlop={10}
                className="active:opacity-70"
            >
                <Info size={20} color={colors['muted-foreground']} />
            </Pressable>
            {/* Switch is a native control, so its colors come from tokens as
                raw values rather than classes. */}
            <Switch
                value={value}
                onValueChange={onChange}
                disabled={!canUseAcceleratedExam}
                accessibilityLabel="Tryb przyspieszony"
                accessibilityState={{ disabled: !canUseAcceleratedExam }}
                trackColor={{ false: colors.muted, true: colors.primary }}
                thumbColor={colors.surface}
                ios_backgroundColor={colors.muted}
            />

            <Modal
                visible={open}
                transparent
                animationType="fade"
                onRequestClose={() => setOpen(false)}
            >
                <View className="flex-1 justify-end bg-black/40">
                    <Card className="gap-3 rounded-b-none pb-8">
                        <Text weight="bold">Tryb przyspieszony</Text>
                        {acceleratedExamExplanation(canUseAcceleratedExam).map(
                            (paragraph) => (
                                <Text key={paragraph} className="text-dense">
                                    {paragraph}
                                </Text>
                            ),
                        )}
                        <Button
                            variant="outline"
                            onPress={() => setOpen(false)}
                        >
                            Zamknij
                        </Button>
                    </Card>
                </View>
            </Modal>
        </View>
    );
}
