import { Pressable, View, type TextStyle } from 'react-native';

import { Check, Lock } from 'lucide-react-native';

import { Text } from '@/components/ui';
import { cn } from '@/lib/cn';
import { plural } from '@/lib/plural';
import { useThemeColors } from '@/theme/useThemeColors';

import { formatBytes } from './format';

// Sizes and counts are scanned down a column rather than read (DESIGN.md §5
// point 4). React Native takes this as a style, never as a class.
const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

// Both numbers come from the manifest: hard-coded sizes start lying the first
// time the ministry republishes the catalog. The box matches the shared
// `Checkbox` to the pixel, but that primitive has no locked state to offer.
export function LayerRow({
    title,
    questionCount,
    bytes,
    checked,
    locked = false,
    last = false,
    onChange,
}: {
    title: string;
    questionCount: number;
    bytes: number;
    checked: boolean;
    locked?: boolean;
    last?: boolean;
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
            className={cn(
                // 44 px is the floor for a touch target on this project; px-5
                // puts the box on the same vertical line as every other row.
                'min-h-[44px] flex-row items-center gap-3 px-5 py-3',
                !locked && 'active:bg-muted',
                !last && 'border-b border-border',
            )}
        >
            <View
                className={cn(
                    'size-6 items-center justify-center rounded-md border-2',
                    checked ? 'border-primary bg-primary' : 'border-border',
                )}
            >
                {locked ? (
                    <Lock
                        size={14}
                        color={colors['primary-foreground']}
                        aria-hidden
                    />
                ) : checked ? (
                    <Check
                        size={16}
                        strokeWidth={3}
                        color={colors['primary-foreground']}
                        aria-hidden
                    />
                ) : null}
            </View>
            <View className="flex-1 gap-0.5">
                <Text weight="bold">{title}</Text>
                <Text className="text-dense text-muted-foreground">
                    {questions}
                </Text>
            </View>
            <Text className="text-dense text-muted-foreground" style={TABULAR}>
                {formatBytes(bytes)}
            </Text>
        </Pressable>
    );
}
