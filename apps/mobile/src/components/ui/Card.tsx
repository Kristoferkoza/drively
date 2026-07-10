import { View, type ViewProps } from 'react-native';

import { cn } from '@/lib/cn';

export function Card({ className, children, ...rest }: ViewProps) {
    return (
        <View
            className={cn(
                'rounded-lg border border-border bg-card p-4 shadow-sm',
                className,
            )}
            {...rest}
        >
            {children}
        </View>
    );
}
