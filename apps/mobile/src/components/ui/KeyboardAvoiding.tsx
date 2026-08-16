import { type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';

/**
 * Lifts a form above the keyboard.
 *
 * Thirteen screens repeated the same platform rule: iOS needs `padding`,
 * Android already resizes the window and does worse with a behaviour set. The
 * rule belongs in one place, because getting it wrong is invisible on the
 * platform the author happens to be testing on.
 */
export function KeyboardAvoiding({
    children,
    className,
    /** Height of a header the keyboard would otherwise hide, iOS only. */
    verticalOffset,
}: {
    children: ReactNode;
    className?: string;
    verticalOffset?: number;
}) {
    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={
                Platform.OS === 'ios' ? verticalOffset : undefined
            }
            className={className}
        >
            {children}
        </KeyboardAvoidingView>
    );
}
