import Link from 'next/link';

import { schoolRoutes } from '@/lib/routes';

// An instructor's categories are set on their staff card, so the hint leads there.
export const MissingInstructorHint = ({
    schoolSlug,
    category,
}: {
    schoolSlug: string;
    category: string;
}) => (
    <Link
        href={schoolRoutes.staff.format({ schoolSlug })}
        className="text-primary-text underline"
    >
        Dodaj instruktora z kategorią {category}
    </Link>
);
