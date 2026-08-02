import { View, type ViewProps } from 'react-native';

import { cn } from '@/lib/cn';

export function Card({ className, children, ...rest }: ViewProps) {
    return (
        <View
            className={cn(
                // No shadow: a card standing in the page flow is separated by
                // its edge, and elevation is reserved for layers lifted above
                // the content (DESIGN.md §5). Every card in a feed carrying the
                // same shadow makes none of them more important - the web card
                // never had one, and this is what that difference was
                // (L26-HYG-05).
                'rounded-lg border border-border bg-card p-4',
                className,
            )}
            {...rest}
        >
            {children}
        </View>
    );
}
