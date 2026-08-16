import { View } from 'react-native';

/**
 * How far along something is, as a filled track.
 *
 * Four screens drew this bar and did the same arithmetic above it, which is
 * four chances for a divide-by-zero or an overflowing bar. The share is capped
 * here, and a total of zero reads as empty rather than as complete.
 */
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
