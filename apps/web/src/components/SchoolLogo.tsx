import Image from 'next/image';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

import { cn } from '@/lib/cn';
import { resolveMediaUrl } from '@/lib/media-url';

const getInitials = (schoolName: string) =>
    schoolName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();

interface SchoolLogoProps {
    logoUrl?: string | null;
    schoolName: string;
    className?: string;
    fallbackClassName?: string;
}

export const SchoolLogo = ({
    logoUrl,
    schoolName,
    className,
    fallbackClassName,
}: SchoolLogoProps) => {
    const resolvedLogoUrl = resolveMediaUrl(logoUrl);

    return (
        <Avatar className={cn('size-11 shrink-0 rounded-md', className)}>
            {resolvedLogoUrl && (
                // Through the image pipeline rather than as a bare tag: the
                // stored logo is whatever the school uploaded, and at 44 px
                // square a full-size original is the download nobody needs.
                // `asChild` keeps Radix's load tracking, so a logo that fails
                // still falls back to the initials below.
                <AvatarImage asChild>
                    <Image
                        src={resolvedLogoUrl}
                        alt={`Logo szkoły ${schoolName}`}
                        fill
                        sizes="44px"
                        className="object-cover"
                    />
                </AvatarImage>
            )}
            <AvatarFallback
                className={cn(
                    'bg-primary/10 text-primary-text rounded-md text-sm font-bold',
                    fallbackClassName,
                )}
            >
                {getInitials(schoolName)}
            </AvatarFallback>
        </Avatar>
    );
};
