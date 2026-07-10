import { View } from 'react-native';

import { Text } from '@/components/ui';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/date';

import { type ChatMessage as ChatMessageData } from './api';

export function ChatMessage({ message }: { message: ChatMessageData }) {
    const own = message.isOwn;
    return (
        <View className={own ? 'items-end' : 'items-start'}>
            <View
                className={cn(
                    'max-w-[80%] gap-1 rounded-lg px-3 py-2',
                    own ? 'bg-primary' : 'bg-muted',
                )}
            >
                {!own ? (
                    <Text
                        weight="bold"
                        className="text-xs text-muted-foreground"
                    >
                        {message.senderName}
                    </Text>
                ) : null}
                <Text
                    className={
                        own ? 'text-primary-foreground' : 'text-foreground'
                    }
                >
                    {message.body}
                </Text>
                <Text
                    className={cn(
                        'text-xxs',
                        own
                            ? 'text-primary-foreground/70'
                            : 'text-muted-foreground',
                    )}
                >
                    {formatDateTime(message.createdAt)}
                </Text>
            </View>
        </View>
    );
}
