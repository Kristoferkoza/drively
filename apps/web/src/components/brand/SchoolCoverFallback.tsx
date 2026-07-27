import { Building2 } from 'lucide-react';

import { SignTile } from '@/components/brand/SignTile';

import { cn } from '@/lib/cn';

interface SchoolCoverFallbackProps {
    /** School name, announced instead of the missing photo. */
    schoolName: string;
    className?: string;
}

/**
 * Cover shown when a school has not uploaded a photo.
 *
 * Both school lists used to fall back to the same stock road photo from a photo
 * bank, so a page of schools without their own picture rendered a column of
 * identical images - the clearest "template" signal the public surface had. The
 * brand sign on a plain surface says the same thing honestly: there is no photo
 * yet.
 */
export const SchoolCoverFallback = ({
    schoolName,
    className,
}: SchoolCoverFallbackProps) => (
    <div
        className={cn(
            'bg-sky flex h-full w-full items-center justify-center',
            className,
        )}
        role="img"
        aria-label={`${schoolName}: brak zdjęcia szkoły`}
    >
        <SignTile icon={Building2} variant="soft" size="lg" />
    </div>
);
