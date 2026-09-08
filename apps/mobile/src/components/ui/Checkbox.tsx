import { Linking, Pressable, View } from 'react-native';

import { Check, ExternalLink } from 'lucide-react-native';

import { Text } from './Text';

// The whole row is the target, not the 20 px box. `document` renders its link
// as a sibling pressable: nested in the row it would fight the toggle for the
// same touch.
export function Checkbox({
    label,
    checked,
    onChange,
    error,
    document,
}: {
    label: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
    error?: string;
    document?: { label: string; url: string };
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
                    {checked && (
                        <Check
                            size={16}
                            color="white"
                            strokeWidth={3}
                            aria-hidden
                        />
                    )}
                </View>
                <Text className="flex-1 text-dense">{label}</Text>
            </Pressable>

            {document && (
                <Pressable
                    onPress={() => void Linking.openURL(document.url)}
                    accessibilityRole="link"
                    accessibilityLabel={`${document.label}, otwiera się w przeglądarce`}
                    className="min-h-[44px] flex-row items-center gap-2 pl-9"
                >
                    <Text className="text-dense font-bold text-link underline">
                        {document.label}
                    </Text>
                    <ExternalLink size={14} aria-hidden />
                </Pressable>
            )}

            {error && (
                <Text
                    className="text-dense text-destructive"
                    accessibilityRole="alert"
                >
                    {error}
                </Text>
            )}
        </View>
    );
}
