import { Pressable, View } from 'react-native';

import { Check, Lock } from 'lucide-react-native';

import { Text } from '@/components/ui';
import { plural } from '@/lib/plural';
import { useThemeColors } from '@/theme/useThemeColors';

import { formatBytes } from './format';

/**
 * One downloadable layer: what it costs and what it buys.
 *
 * Both numbers come from the manifest rather than the app, because hard-coded
 * sizes start lying the first time the ministry republishes the catalog, and a
 * number that lies is worse than no number.
 *
 * The text layer is locked on: without the questions there is nothing to study.
 */
export function LayerRow({
    title,
    questionCount,
    bytes,
    checked,
    locked = false,
    onChange,
}: {
    title: string;
    questionCount: number;
    bytes: number;
    checked: boolean;
    locked?: boolean;
    onChange?: (checked: boolean) => void;
}) {
    const colors = useThemeColors();
    const questions = `${questionCount} ${plural(questionCount, 'pytanie', 'pytania', 'pytań')}`;

    return (
        <Pressable
            onPress={locked ? undefined : () => onChange?.(!checked)}
            disabled={locked}
            accessibilityRole="checkbox"
            accessibilityState={{ checked, disabled: locked }}
            accessibilityLabel={`${title}, ${questions}, ${formatBytes(bytes)}`}
            // 44 px is the floor for a touch target on this project.
            className="min-h-[44px] flex-row items-center gap-3 rounded-lg border border-border bg-card p-4"
        >
            <View
                className={`h-6 w-6 items-center justify-center rounded border ${
                    checked ? 'border-primary bg-primary' : 'border-border'
                }`}
            >
                {locked ? (
                    <Lock size={14} color={colors['primary-foreground']} />
                ) : checked ? (
                    <Check size={16} color={colors['primary-foreground']} />
                ) : null}
            </View>
            <View className="flex-1 gap-0.5">
                <Text weight="bold">{title}</Text>
                <Text className="text-dense text-muted-foreground">
                    {questions} dostępnych bez internetu
                </Text>
            </View>
            <Text className="text-dense text-muted-foreground">
                {formatBytes(bytes)}
            </Text>
        </Pressable>
    );
}
