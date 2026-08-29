import { useState, type ReactNode } from 'react';
import {
    ScrollView,
    View,
    type LayoutChangeEvent,
    type NativeScrollEvent,
    type NativeSyntheticEvent,
} from 'react-native';

import { cn } from '@/lib/cn';
import { useThemeColors } from '@/theme/useThemeColors';

/**
 * A horizontal list that admits it continues.
 *
 * A row of chips cut off mid-word at the screen edge reads as a rendering bug
 * rather than as something scrollable; that is exactly how the staff screen
 * looked ("Eg…"). The fade is drawn with RN 0.81's
 * `experimental_backgroundImage`, so no native gradient module is needed.
 *
 * The fade appears only once layout proves the content overflows, and the
 * leading one only once the user has scrolled away from the start: a permanent
 * fade would lie about a list that fits.
 */
export function HScroll({
    children,
    className,
    // Defaults to the screen gutter, because the common case is a row that runs
    // edge to edge. Inside a padded container, pass `gap-2` on its own.
    contentClassName = 'gap-2 px-5',
    testID,
}: {
    children: ReactNode;
    className?: string;
    contentClassName?: string;
    testID?: string;
}) {
    const colors = useThemeColors();
    const [viewport, setViewport] = useState(0);
    const [content, setContent] = useState(0);
    const [offset, setOffset] = useState(0);

    const overflows = content > viewport + 1;
    const atEnd = offset + viewport >= content - 1;
    const showEnd = overflows && !atEnd;
    const showStart = overflows && offset > 1;

    const fade = (side: 'start' | 'end') => ({
        experimental_backgroundImage: `linear-gradient(${
            side === 'end' ? '90deg' : '270deg'
        }, ${withAlpha(colors.background, 0)} 0%, ${colors.background} 100%)`,
    });

    return (
        <View className={cn('relative', className)}>
            <ScrollView
                testID={testID}
                horizontal
                showsHorizontalScrollIndicator={false}
                onLayout={(event: LayoutChangeEvent) =>
                    setViewport(event.nativeEvent.layout.width)
                }
                onContentSizeChange={(width) => setContent(width)}
                onScroll={(event: NativeSyntheticEvent<NativeScrollEvent>) =>
                    setOffset(event.nativeEvent.contentOffset.x)
                }
                scrollEventThrottle={16}
                contentContainerClassName={contentClassName}
            >
                {children}
            </ScrollView>

            {showStart && (
                <View
                    testID="hscroll-fade-start"
                    aria-hidden
                    pointerEvents="none"
                    className="absolute bottom-0 left-0 top-0 w-8"
                    style={fade('start')}
                />
            )}
            {showEnd && (
                <View
                    testID="hscroll-fade-end"
                    aria-hidden
                    pointerEvents="none"
                    className="absolute bottom-0 right-0 top-0 w-8"
                    style={fade('end')}
                />
            )}
        </View>
    );
}

/** The gradient needs the same colour twice, once fully transparent. */
function withAlpha(hex: string, alpha: number): string {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
