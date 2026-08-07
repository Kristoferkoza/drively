import { Pressable, View } from 'react-native';

import { Check } from 'lucide-react-native';

import { Text } from './Text';

/**
 * A consent a person gives by tapping, not a form control borrowed from the web.
 *
 * The whole row is the target rather than the box: on a phone a 20 px square is
 * a miss waiting to happen, and the label is the part somebody actually reads.
 * The error sits under the row for the same reason a field error does.
 */
export function Checkbox({
    label,
    checked,
    onChange,
    error,
}: {
    label: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
    error?: string;
}) {
    return (
        <View className="gap-1.5">
            <Pressable
                onPress={() => onChange(!checked)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked }}
                accessibilityLabel={label}
                className="min-h-[44px] flex-row items-center gap-3 py-1"
            >
                <View
                    className={
                        checked
                            ? 'size-6 items-center justify-center rounded-md border-2 border-primary bg-primary'
                            : 'size-6 items-center justify-center rounded-md border-2 border-border'
                    }
                >
                    {checked ? (
                        <Check
                            size={16}
                            color="white"
                            strokeWidth={3}
                            aria-hidden
                        />
                    ) : null}
                </View>
                <Text className="flex-1 text-sm">{label}</Text>
            </Pressable>

            {error ? (
                <Text
                    className="text-sm text-destructive"
                    accessibilityRole="alert"
                >
                    {error}
                </Text>
            ) : null}
        </View>
    );
}
