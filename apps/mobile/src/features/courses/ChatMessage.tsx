import { View } from 'react-native';

import { Text } from '@/components/ui';
import { ReportButton } from '@/features/moderation/ReportButton';
import { type ContentReportReason } from '@/features/moderation/api';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/date';

import { type ChatMessage as ChatMessageData } from './api';

interface ChatMessageProps {
    message: ChatMessageData;
    /** Report trigger for a received message (QA-STORE-005/D1), omitted for `isOwn`. */
    onReport?: (reason: ContentReportReason) => Promise<void>;
}

export function ChatMessage({ message, onReport }: ChatMessageProps) {
    const own = message.isOwn;
    return (
        <View className={own ? 'items-end' : 'items-start'}>
            <View
                className={cn(
                    'max-w-[80%] gap-1 rounded-lg px-3 py-2',
                    own ? 'bg-primary' : 'bg-muted',
                )}
            >
                {!own && (
                    <Text
                        weight="bold"
                        className="text-caption text-muted-foreground"
                    >
                        {message.senderName}
                    </Text>
                )}
                <Text
                    className={
                        own ? 'text-primary-foreground' : 'text-foreground'
                    }
                >
                    {message.body}
                </Text>
                <Text
                    className={cn(
                        'text-caption',
                        own
                            ? 'text-primary-foreground/70'
                            : 'text-muted-foreground',
                    )}
                >
                    {formatDateTime(message.createdAt)}
                </Text>
                {!own && onReport && <ReportButton onReport={onReport} />}
            </View>
        </View>
    );
}
