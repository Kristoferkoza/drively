import { Building2 } from 'lucide-react';

import { SignTile } from '@/components/brand/SignTile';

import { cn } from '@/lib/cn';
import { getSchoolCoverPattern } from '@/lib/school-identity';

interface SchoolCoverFallbackProps {
    /** School name, announced instead of the missing photo. */
    schoolName: string;
    className?: string;
}

// The pattern behind the sign is chosen from the school's name, so a page of
// schools with no picture of their own varies instead of repeating one image.
export const SchoolCoverFallback = ({
    schoolName,
    className,
}: SchoolCoverFallbackProps) => (
    <div
        className={cn(
            'bg-sky relative flex h-full w-full items-center justify-center',
            className,
        )}
        role="img"
        aria-label={`${schoolName}: brak zdjęcia szkoły`}
    >
        <div
            aria-hidden="true"
            className="absolute inset-0 text-blue-600/10"
            style={{ backgroundImage: getSchoolCoverPattern(schoolName) }}
        />

        <SignTile
            icon={Building2}
            variant="soft"
            size="lg"
            className="relative"
        />
    </div>
);
