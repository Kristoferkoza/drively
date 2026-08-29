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
    showSaved = true,
}: {
    post: DriverZonePost;
    onPress: () => void;
    /**
     * Off on the saved list, where every row is saved and the badge would say
     * the same thing as the screen title, once per card.
     */
    showSaved?: boolean;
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

                    {post.excerpt && (
                        <Text className="text-dense text-muted-foreground">
                            {post.excerpt}
                        </Text>
                    )}

                    {meta && (
                        <Text className="text-caption text-muted-foreground">
                            {meta}
                        </Text>
                    )}

                    {/*
                     * One badge slot, and the two kinds fill it with the fact
                     * each of them has. On a material that is whether it is
                     * already on the reader's own list, so browsing does not
                     * mean re-opening entries they saved last week.
                     */}
                    {post.kind === 'LEGAL_UPDATE' &&
                        post.legalImpactLevelLabel && (
                            <View className="flex-row">
                                <Badge variant="secondary">
                                    {post.legalImpactLevelLabel}
                                </Badge>
                            </View>
                        )}

                    {showSaved &&
                        post.kind === 'EDUCATIONAL_MATERIAL' &&
                        post.isSaved && (
                            <View className="flex-row">
                                <Badge variant="secondary">Zapisane</Badge>
                            </View>
                        )}
                </View>

                <ChevronRight size={20} color={colors['muted-foreground']} />
            </Card>
        </Pressable>
    );
}
