import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

import { cn } from '@/lib/cn';

export const UserAvatar = ({
    avatarUrl,
    fullName,
    className,
    fallbackClassName,
}: {
    avatarUrl?: string;
    fullName: string;
    className?: string;
    fallbackClassName?: string;
}) => (
    <Avatar className={cn('size-10 shrink-0', className)}>
        <AvatarImage src={avatarUrl} alt={fullName} />
        <AvatarFallback className={fallbackClassName}>
            {fullName
                .split(' ')
                .map((n) => n[0])
                .join('')}
        </AvatarFallback>
    </Avatar>
);
