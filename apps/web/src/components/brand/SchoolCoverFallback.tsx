import { Building2 } from 'lucide-react';

import { SignTile } from '@/components/brand/SignTile';

import { cn } from '@/lib/cn';
import { getSchoolCoverPattern } from '@/lib/school-identity';

interface SchoolCoverFallbackProps {
    /** School name, announced instead of the missing photo. */
    schoolName: string;
    className?: string;
}

// Both school lists used to fall back to the same stock road photo, so a page
// of schools without their own picture rendered a column of identical images,
// the clearest "template" signal the public surface had. The panel behind the
// brand sign carries a hairline pattern chosen from the school's name, so the
// geometry varies while the hue never does.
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
