import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

import { cn } from '@/lib/cn';
import { resolveMediaUrl } from '@/lib/media-url';

export const UserAvatar = ({
    avatarUrl,
    fullName,
    className,
    fallbackClassName,
}: {
    avatarUrl?: string | null;
    fullName: string;
    className?: string;
    fallbackClassName?: string;
}) => {
    const resolvedAvatarUrl = resolveMediaUrl(avatarUrl);

    return (
        <Avatar className={cn('size-10 shrink-0', className)}>
            {resolvedAvatarUrl ? (
                <AvatarImage src={resolvedAvatarUrl} alt={fullName} />
            ) : null}
            <AvatarFallback className={fallbackClassName}>
                {fullName
                    .split(' ')
                    .map((n) => n[0])
                    .join('')}
            </AvatarFallback>
        </Avatar>
    );
};
