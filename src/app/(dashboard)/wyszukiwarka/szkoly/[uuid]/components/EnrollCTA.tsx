import Link from 'next/link';

import { ChevronRight } from 'lucide-react';

import { Button } from '@/components/ui/button';

import type { LicenseCategoryCode } from '@/lib/category';

interface EnrollCTAProps {
    schoolUuid: string;
    selectedCategory: LicenseCategoryCode | null;
}

export const EnrollCTA = ({ schoolUuid, selectedCategory }: EnrollCTAProps) => {
    const baseHref = `/app/courses/enroll/${schoolUuid}`;
    const href = selectedCategory
        ? `${baseHref}?category=${encodeURIComponent(selectedCategory)}`
        : baseHref;

    return (
        <div className="from-background via-background fixed right-0 bottom-20 left-0 bg-linear-to-t to-transparent p-4 md:static md:mx-auto md:max-w-4xl md:bg-none md:p-4">
            <Button className="w-full" asChild>
                <Link href={href}>
                    Zapisz się na kurs
                    <ChevronRight
                        className="size-4 shrink-0"
                        aria-hidden="true"
                    />
                </Link>
            </Button>
        </div>
    );
};
