import { useEffect } from 'react';
import { View, type ViewProps } from 'react-native';

import Animated, {
    useAnimatedStyle,
    useReducedMotion,
    useSharedValue,
    withRepeat,
    withTiming,
} from 'react-native-reanimated';

import { cn } from '@/lib/cn';

/**
 * A placeholder in the shape of what is coming.
 *
 * Every data screen here shows a bare centred spinner while it waits, so the list
 * that arrives has no relation to what stood in its place. The web side had the
 * same gap and got the same answer (`components/ui/skeleton.tsx`); there is no
 * layout-shift metric in React Native, so this is purely about the wait feeling
 * shorter and the screen not rearranging itself under the reader's eyes.
 *
 * The pulse stops under reduced motion, as everything else does
 * (`.claude/rules/mobile-expo.md`), and the block carries no meaning on its own:
 * `QueryState` names the wait in text, which is what a screen reader gets.
 */
export function Skeleton({ className, style, ...rest }: ViewProps) {
    const opacity = useSharedValue(0.55);
    const reduceMotion = useReducedMotion();

    useEffect(() => {
        if (reduceMotion) {
            opacity.value = 0.55;
            return;
        }
        opacity.value = withRepeat(withTiming(1, { duration: 900 }), -1, true);
    }, [opacity, reduceMotion]);

    const animated = useAnimatedStyle(() => ({ opacity: opacity.value }));

    return (
        <Animated.View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            className={cn('rounded-md bg-muted', className)}
            style={[animated, style]}
            {...rest}
        />
    );
}

/** A stack of cards, the shape most list screens land on. */
export function SkeletonList({ items = 5 }: { items?: number }) {
    return (
        <View className="gap-4">
            {Array.from({ length: items }, (_, index) => (
                <Skeleton key={index} className="h-24 w-full" />
            ))}
        </View>
    );
}

/** A title and a few rows of label plus value, for detail screens. */
export function SkeletonDetail({ rows = 6 }: { rows?: number }) {
    return (
        <View className="gap-4">
            <Skeleton className="h-7 w-2/3" />
            <View className="gap-3">
                {Array.from({ length: rows }, (_, index) => (
                    <View key={index} className="gap-2">
                        <Skeleton className="h-3 w-1/3" />
                        <Skeleton className="h-5 w-3/4" />
                    </View>
                ))}
            </View>
        </View>
    );
}
