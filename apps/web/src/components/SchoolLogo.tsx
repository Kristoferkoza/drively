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
                // Through the image pipeline: the stored logo is the full upload, far more than 44 px
                // needs. `asChild` keeps Radix's load tracking, so a failed logo falls back to initials.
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
