import { View } from 'react-native';

// The share is capped here and a total of zero reads as empty, because four
// screens each repeated this arithmetic and each could divide by zero.
export function ProgressBar({
    done,
    total,
    size = 'md',
    /** Overrides the accent, for a track that carries a category colour. */
    color,
}: {
    done: number;
    total: number;
    size?: 'sm' | 'md';
    color?: string;
}) {
    const percent =
        total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;

    return (
        <View
            className={`overflow-hidden rounded-full bg-muted ${
                size === 'sm' ? 'h-1.5' : 'h-2'
            }`}
        >
            <View
                className={`h-full rounded-full ${color ? '' : 'bg-primary'}`}
                style={{
                    width: `${percent}%`,
                    ...(color ? { backgroundColor: color } : {}),
                }}
            />
        </View>
    );
}
