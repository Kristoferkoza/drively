import { AlertTriangle } from 'lucide-react';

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
            <div className="flex items-start gap-2">
                <AlertTriangle
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                />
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
            </div>
        </div>
    );
};
