import { LinkIcon } from 'lucide-react';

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
                <div className="text-muted-foreground flex min-w-0 items-start gap-2 text-sm leading-relaxed">
                    <LinkIcon
                        className="mt-0.5 size-4 shrink-0"
                        aria-hidden="true"
                    />
                    <span className="min-w-0 wrap-break-word">
                        Źródło: {post.sourceLabel}
                    </span>
                </div>
            )}

            {post.isDrivelyIntermediated && (
                <p className="text-muted-foreground text-sm leading-relaxed">
                    Kontakt lub zakup możesz obsłużyć bezpośrednio przez
                    Drively.
                </p>
            )}
        </div>
    );
};
