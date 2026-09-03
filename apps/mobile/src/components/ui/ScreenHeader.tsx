import { type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import Animated from 'react-native-reanimated';

import { Plate } from './Plate';
import { Heading, Text } from './Text';

/**
 * The "Tablica" header (DESIGN.md §5): the blue plate with a white letter that
 * a training car carries on its roof. It names the object of the screen and,
 * beside it, the one number that actually matters here.
 *
 * The premise is that every screen has an object, even the ones that look like
 * they do not: on the learner's feed it is the course, not a person, so the
 * plate carries the licence category and the hours driven so far.
 *
 * The gradient uses RN 0.81's `experimental_backgroundImage` rather than a
 * native module. Verified on a device. If an SDK bump renames the prefix, this
 * is the single place to change.
 */
export function ScreenHeader({
    plate,
    eyebrow,
    title,
    stats = [],
    children,
    style,
    statsStyle,
}: {
    /**
     * The letter on the plate, when the object actually has one: a licence
     * category, or the trade's own "L". Omitted when it would be decoration,
     * which is what the first letter of a school's name turned out to be
     * (owner's note, 2026-08-29). A plate that means nothing is worse than no
     * plate, because it invites the reader to work out what it stands for.
     */
    plate?: string;
    eyebrow?: string;
    title: string;
    /**
     * At most three. They share the row as equal columns, and a fourth column
     * is narrower than the shortest label this app uses. A header that wants a
     * fourth number is a header that has stopped choosing.
     */
    stats?: { label: string; value: string }[];
    /** Anything the screen needs on the plate itself, such as a progress bar. */
    children?: ReactNode;
    /**
     * A screen driving the plate off scroll position (L26-MDS-07) passes a
     * `useAnimatedStyle` result here. Merged after the base padding, so an
     * animated `paddingTop`/`paddingBottom` overrides it; anyone not passing
     * this gets exactly the static plate it always had.
     */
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

            {stats.length > 0 && (
                <Animated.View
                    testID="screen-header-stats"
                    // Equal columns, so a long label wraps inside its own
                    // column instead of pushing the last stat onto a line of
                    // its own: an orphan reads as a layout accident, not as a
                    // third number.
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
