import { LinkIcon } from 'lucide-react';

import { IconText } from '@/components/IconText';

import type { DriverZonePost } from '../../lib/schemas';

interface DriverZonePostResourceSummaryProps {
    post: DriverZonePost;
}

export const DriverZonePostResourceSummary = ({
    post,
}: DriverZonePostResourceSummaryProps) => {
    if (!post.sourceLabel && !post.isDrivelyIntermediated) return null;

    return (
        <div className="space-y-3">
            {post.sourceLabel && (
                <IconText
                    icon={LinkIcon}
                    align="start"
                    size="sm"
                    className="text-muted-foreground leading-relaxed"
                    childrenAsText
                >
                    Źródło: {post.sourceLabel}
                </IconText>
            )}

            {post.isDrivelyIntermediated && (
                <p className="text-muted-foreground text-sm leading-relaxed">
                    Kontakt lub zakup możesz obsłużyć bezpośrednio przez
                    Drivingo.
                </p>
            )}
        </div>
    );
};
