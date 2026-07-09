import { AlertTriangle } from 'lucide-react';

import { IconText } from '@/components/IconText';

import { formatDate } from '@/lib/formatters/date';

import type { DriverZonePost } from '../../lib/schemas';

interface ContentFreshnessNoticeProps {
    post: DriverZonePost;
}

export const ContentFreshnessNotice = ({
    post,
}: ContentFreshnessNoticeProps) => {
    if (post.contentFreshnessStatus === 'CURRENT') return null;

    return (
        <div className="bg-muted/40 space-y-2 rounded-lg border p-4 text-sm leading-6">
            <IconText
                icon={AlertTriangle}
                align="start"
                size="sm"
                iconTone="default"
            >
                <div className="space-y-1">
                    <p className="font-bold">
                        {post.contentFreshnessStatusLabel}
                    </p>
                    {post.contentFreshnessNote && (
                        <p className="text-muted-foreground">
                            {post.contentFreshnessNote}
                        </p>
                    )}
                    {post.contentLastReviewedAt && (
                        <p className="text-muted-foreground">
                            Ostatnio sprawdzono{' '}
                            {formatDate(post.contentLastReviewedAt)}
                        </p>
                    )}
                </div>
            </IconText>
        </div>
    );
};
