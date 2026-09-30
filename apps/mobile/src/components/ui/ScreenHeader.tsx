import { type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import Animated from 'react-native-reanimated';

import { Plate } from './Plate';
import { Skeleton } from './Skeleton';
import { Heading, Text } from './Text';

// The header plate a training car carries on its roof, naming the object of the
// screen and the one number that matters here. The gradient uses RN 0.81's
// `experimental_backgroundImage`, so an SDK rename changes only this file.
export function ScreenHeader({
    plate,
    eyebrow,
    title,
    stats = [],
    statsLoading,
    children,
    style,
    statsStyle,
}: {
    // The letter on the plate, when the object has one: a licence category or
    // the trade's own "L". Omitted when it would be decoration, because a plate
    // that means nothing invites the reader to work out what it stands for.
    plate?: string;
    eyebrow?: string;
    title: string;
    /** At most three: a fourth column is narrower than the shortest label this app uses. */
    stats?: { label: string; value: string }[];
    // The wait, named for the screen reader. While set, a skeleton holds the stats
    // row, so the header does not grow and shove the screen down when they land.
    statsLoading?: string;
    /** Anything the screen needs on the plate itself, such as a progress bar. */
    children?: ReactNode;
    // A screen animating the plate passes a `useAnimatedStyle` result here.
    // Merged after the base padding, so an animated `paddingTop` overrides it.
    style?: StyleProp<ViewStyle>;
    /** Same idea, scoped to the stats row, so it can fade independently. */
    statsStyle?: StyleProp<ViewStyle>;
}) {
    return (
        <Animated.View
            className="gap-4 px-5 pb-6 pt-6"
            style={[
                {
                    experimental_backgroundImage:
                        'linear-gradient(160deg, #0E6CCA 0%, #23497F 100%)',
                },
                style,
            ]}
        >
            <View className="flex-row items-center gap-3">
                {plate && <Plate sign={plate} />}

                <View className="flex-1">
                    {eyebrow && (
                        <Text className="text-caption text-primary-foreground opacity-80">
                            {eyebrow}
                        </Text>
                    )}
                    <Heading className="text-title text-primary-foreground">
                        {title}
                    </Heading>
                </View>
            </View>

            {statsLoading && (
                <View
                    accessibilityRole="progressbar"
                    accessibilityLabel={statsLoading}
                    className="gap-2 border-t border-primary-foreground/25 pt-4"
                >
                    <Skeleton className="h-3 w-1/3" />
                    <Skeleton className="h-4 w-2/3" />
                </View>
            )}

            {stats.length > 0 && (
                <Animated.View
                    testID="screen-header-stats"
                    // Equal columns, so a long label wraps inside its own column
                    // instead of pushing the last stat onto a line of its own,
                    // where an orphan reads as a layout accident.
                    className="flex-row gap-x-6 border-t border-primary-foreground/25 pt-4"
                    style={statsStyle}
                >
                    {stats.map((stat) => (
                        <View key={stat.label} className="flex-1 gap-0.5">
                            <Text className="text-label uppercase text-primary-foreground opacity-70">
                                {stat.label}
                            </Text>
                            <Text
                                weight="bold"
                                className="text-dense text-primary-foreground"
                                style={{ fontVariant: ['tabular-nums'] }}
                            >
                                {stat.value}
                            </Text>
                        </View>
                    ))}
                </Animated.View>
            )}

            {children}
        </Animated.View>
    );
}
