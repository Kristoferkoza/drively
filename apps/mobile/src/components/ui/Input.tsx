import { useState, type Ref } from 'react';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';

import { Eye, EyeOff } from 'lucide-react-native';

import { cn } from '@/lib/cn';
import { useThemeColors } from '@/theme/useThemeColors';

// Token-styled text input. The border switches to the focus-ring color while
// focused (mirrors the web input); placeholderTextColor needs a raw hex, so it
// resolves against the active scheme.
export function Input({
    className,
    onFocus,
    onBlur,
    secureTextEntry,
    ref,
    ...rest
}: TextInputProps & { ref?: Ref<TextInput> }) {
    const [focused, setFocused] = useState(false);
    // Every password field gets a reveal toggle from here, so a screen never
    // has to ask for one on its own: nobody could see what they typed before
    // this, on any of the app's nine password fields.
    const [revealed, setRevealed] = useState(false);
    const colors = useThemeColors();

    const input = (
        <TextInput
            ref={ref}
            placeholderTextColor={colors['muted-foreground']}
            secureTextEntry={secureTextEntry && !revealed}
            className={cn(
                'min-h-[44px] rounded-md border bg-surface px-4 py-3 text-body text-foreground',
                focused ? 'border-ring' : 'border-input',
                secureTextEntry && 'pr-12',
                className,
            )}
            onFocus={(e) => {
                setFocused(true);
                onFocus?.(e);
            }}
            onBlur={(e) => {
                setFocused(false);
                onBlur?.(e);
            }}
            {...rest}
        />
    );

    if (!secureTextEntry) return input;

    return (
        <View className="relative justify-center">
            {input}
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={revealed ? 'Ukryj hasło' : 'Pokaż hasło'}
                onPress={() => setRevealed((current) => !current)}
                // Stretches to the input's own height rather than naming one,
                // so the icon stays centred whatever that height resolves to.
                className="absolute bottom-0 right-1 top-0 items-center justify-center px-3"
            >
                {revealed ? (
                    <EyeOff size={20} color={colors['muted-foreground']} />
                ) : (
                    <Eye size={20} color={colors['muted-foreground']} />
                )}
            </Pressable>
        </View>
    );
}
