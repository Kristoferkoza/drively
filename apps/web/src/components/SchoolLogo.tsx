'use client';

import { useState } from 'react';
import Image from 'next/image';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';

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

/** Initials stand in only without an address or after that address failed to load. */
export const showsSchoolLogo = (logoUrl: string, failedUrl: string | null) =>
    Boolean(logoUrl) && logoUrl !== failedUrl;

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
    const [failedUrl, setFailedUrl] = useState<string | null>(null);

    return (
        <Avatar className={cn('size-11 shrink-0 rounded-md', className)}>
            {showsSchoolLogo(resolvedLogoUrl, failedUrl) ? (
                // Not Radix's AvatarImage: it tracks its own `src`, which `asChild` left
                // empty, so every logo counted as failed and only initials ever showed.
                <Image
                    src={resolvedLogoUrl}
                    alt={`Logo szkoły ${schoolName}`}
                    fill
                    sizes="44px"
                    className="object-cover"
                    onError={() => setFailedUrl(resolvedLogoUrl)}
                />
            ) : (
                <AvatarFallback
                    className={cn(
                        'bg-primary/10 text-primary-text rounded-md text-sm font-bold',
                        fallbackClassName,
                    )}
                >
                    {getInitials(schoolName)}
                </AvatarFallback>
            )}
        </Avatar>
    );
};
