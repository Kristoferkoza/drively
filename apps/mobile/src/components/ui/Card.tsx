import { View, type ViewProps } from 'react-native';

import { cn } from '@/lib/cn';
import { useElevation } from '@/theme/elevation';

export type CardWeight = 'hero' | 'plain' | 'quiet';

// Three weights, because a screen where every container looks identical has no
// hierarchy at all: if each card carries the same border, none of them is more
// important (DESIGN.md §5 point 1). `plain` is the default and renders exactly
// what every existing screen already shows.
//
// The old comment here claimed the missing shadow was purely a design decision.
// It was also a limitation nobody had measured: `shadow-*` classes never worked
// on this stack, because react-native-css-interop discards multi-layer shadows
// and maps `spread` onto `shadowRadius`. Elevation now travels through `style`
// via useElevation, so the decision is finally a real one.
const SURFACE: Record<CardWeight, string> = {
    hero: 'bg-card',
    plain: 'border border-border bg-card',
    quiet: 'bg-muted',
};

export function Card({
    className,
    children,
    weight = 'plain',
    marker = false,
    testID,
    ...rest
}: ViewProps & { weight?: CardWeight; marker?: boolean }) {
    // Only the hero is lifted. Elevation marks a layer above the content, not
    // every card in a feed.
    const elevation = useElevation(weight === 'hero' ? 'raised' : 'flat');

    return (
        <View
            testID={testID}
            // Deliberately a single node. 81 files pass layout classes such as
            // `gap-2` to Card expecting them to govern the children, so the
            // marker is positioned over this node instead of wrapping it.
            className={cn(
                'relative overflow-hidden rounded-lg p-4',
                SURFACE[weight],
                marker && 'pl-5',
                className,
            )}
            style={elevation}
            {...rest}
        >
            {marker && (
                <View
                    testID={testID ? `${testID}-marker` : 'card-marker'}
                    aria-hidden
                    // The vertical bar on the leading edge, in a fixed place,
                    // like the sign on the roof (DESIGN.md §5 point 2). One card
                    // per view gets it: the one naming the object of the screen.
                    className="absolute bottom-0 left-0 top-0 w-1.5 bg-marker"
                />
            )}
            {children}
        </View>
    );
}
