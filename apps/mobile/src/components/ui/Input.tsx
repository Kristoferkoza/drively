import { useState } from 'react';
import { TextInput, type TextInputProps } from 'react-native';

import { cn } from '@/lib/cn';
import { useThemeColors } from '@/theme/useThemeColors';

// Token-styled text input. The border switches to the focus-ring color while
// focused (mirrors the web input); placeholderTextColor needs a raw hex, so it
// resolves against the active scheme.
export function Input({ className, onFocus, onBlur, ...rest }: TextInputProps) {
    const [focused, setFocused] = useState(false);
    const colors = useThemeColors();
    return (
        <TextInput
            placeholderTextColor={colors['muted-foreground']}
            className={cn(
                'min-h-[44px] rounded-md border bg-surface px-4 py-3 text-base text-foreground',
                focused ? 'border-ring' : 'border-input',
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
}
