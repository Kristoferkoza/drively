import { Pressable, View } from 'react-native';

import { ChevronRight } from 'lucide-react-native';

import { Badge, Card, Text } from '@/components/ui';
import { useThemeColors } from '@/theme/useThemeColors';

import type { DriverZonePost } from './api';
import { describePostMeta } from './postMeta';

/** One entry in a reading list (L26-MOB-E01). */
export function PostCard({
    post,
    onPress,
}: {
    post: DriverZonePost;
    onPress: () => void;
}) {
    const colors = useThemeColors();
    const meta = describePostMeta(post);

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={post.title}
            onPress={onPress}
            className="active:opacity-80"
        >
            <Card className="flex-row items-center gap-3">
                <View className="flex-1 gap-1">
                    <Text weight="bold">{post.title}</Text>

                    {post.excerpt ? (
                        <Text className="text-sm text-muted-foreground">
                            {post.excerpt}
                        </Text>
                    ) : null}

                    {meta ? (
                        <Text className="text-xs text-muted-foreground">
                            {meta}
                        </Text>
                    ) : null}

                    {post.kind === 'LEGAL_UPDATE' &&
                    post.legalImpactLevelLabel ? (
                        <View className="flex-row">
                            <Badge variant="secondary">
                                {post.legalImpactLevelLabel}
                            </Badge>
                        </View>
                    ) : null}
                </View>

                <ChevronRight size={20} color={colors['muted-foreground']} />
            </Card>
        </Pressable>
    );
}
