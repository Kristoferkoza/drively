import { ExternalLink } from 'lucide-react';

import { Button } from '@/components/ui/button';

import type { DriverZoneModerationSubmission } from '../../lib/schemas';

interface SubmissionModerationLinkActionsProps {
    post: DriverZoneModerationSubmission;
}

export const SubmissionModerationLinkActions = ({
    post,
}: SubmissionModerationLinkActionsProps) => {
    if (
        !post.externalUrl &&
        !post.purchaseUrl &&
        !post.authorUrl &&
        !post.employerWebsiteUrl
    ) {
        return null;
    }

    return (
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            {post.externalUrl && (
                <Button asChild size="sm" className="w-full sm:w-auto">
                    <a href={post.externalUrl} target="_blank" rel="noreferrer">
                        Otwórz materiał
                        <ExternalLink
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                    </a>
                </Button>
            )}

            {post.purchaseUrl && (
                <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="w-full sm:w-auto"
                >
                    <a href={post.purchaseUrl} target="_blank" rel="noreferrer">
                        Sprawdź dostęp
                        <ExternalLink
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                    </a>
                </Button>
            )}

            {post.authorUrl && (
                <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="w-full sm:w-auto"
                >
                    <a href={post.authorUrl} target="_blank" rel="noreferrer">
                        Profil autora
                        <ExternalLink
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                    </a>
                </Button>
            )}

            {post.employerWebsiteUrl && (
                <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="w-full sm:w-auto"
                >
                    <a
                        href={post.employerWebsiteUrl}
                        target="_blank"
                        rel="noreferrer"
                    >
                        Strona firmy
                        <ExternalLink
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                    </a>
                </Button>
            )}
        </div>
    );
};
