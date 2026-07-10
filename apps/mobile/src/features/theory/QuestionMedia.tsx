import { Image, View } from 'react-native';

import { Text } from '@/components/ui';

import { type PracticeMedia } from './api';

// A question's attached road-sign image or clip.
// ponytail: images render (many questions are unanswerable without them); video
// is noted as web-only for now to avoid pulling in expo-video. Add a player when
// specialist/video questions become a real need in practice modes.
export function QuestionMedia({ media }: { media: PracticeMedia }) {
    if (media.type === 'video') {
        return (
            <View className="rounded-md bg-muted p-3">
                <Text className="text-xs text-muted-foreground">
                    Materiał wideo — obejrzyj w panelu webowym Drivingo.
                </Text>
            </View>
        );
    }
    if (!media.url) return null;
    return (
        <Image
            source={{ uri: media.url }}
            accessibilityLabel={media.alt ?? media.title ?? undefined}
            resizeMode="contain"
            className="w-full rounded-md bg-muted"
            style={{ aspectRatio: 16 / 9 }}
        />
    );
}
