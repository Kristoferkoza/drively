import { Image, View } from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';

import { type PracticeMedia } from './api';

const FRAME_ASPECT_RATIO = 16 / 9;

/**
 * A question's clip.
 *
 * Its own component because `useVideoPlayer` is a hook and the media type is
 * only known at render time. Nothing autoplays: the exam shows a situation once
 * and moves on, but this is practice, where the point is watching the same three
 * seconds until the answer is obvious. The native controls own that.
 *
 * `VideoView` is not a core React Native component, so the size goes through
 * `style` rather than a NativeWind class, which would silently do nothing.
 */
function QuestionVideo({ uri }: { uri: string }) {
    const player = useVideoPlayer(uri);

    return (
        <VideoView
            player={player}
            nativeControls
            contentFit="contain"
            style={{ width: '100%', aspectRatio: FRAME_ASPECT_RATIO }}
        />
    );
}

// A question's attached road-sign image or clip. Both are load-bearing: a third
// of the bank asks about a situation the text does not describe.
export function QuestionMedia({ media }: { media: PracticeMedia }) {
    if (!media.url) return null;

    const label = media.alt ?? media.title ?? undefined;

    if (media.type === 'video') {
        return (
            <View
                accessible
                accessibilityLabel={label ?? 'Nagranie do pytania'}
                className="w-full overflow-hidden rounded-md bg-muted"
            >
                <QuestionVideo uri={media.url} />
            </View>
        );
    }

    return (
        <Image
            source={{ uri: media.url }}
            accessibilityLabel={label}
            resizeMode="contain"
            className="w-full rounded-md bg-muted"
            style={{ aspectRatio: FRAME_ASPECT_RATIO }}
        />
    );
}
