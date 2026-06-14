import Link from 'next/link';

import { ArrowLeft } from 'lucide-react';

import { Button } from '@/components/ui/button';

import type { LicenseCategoryCode } from '@/lib/category';
import { appendQueryString, searchRoutes } from '@/lib/routes';

interface CheckoutHeaderProps {
    courseUuid: string;
    category: LicenseCategoryCode;
    selectedInstructorUuid: string | null;
    selectedExtraUuids: string[];
    selectedVariantUuid: string | null;
}

const buildBackHref = ({
    courseUuid,
    category,
    selectedInstructorUuid,
    selectedExtraUuids,
    selectedVariantUuid,
}: CheckoutHeaderProps) => {
    const params = new URLSearchParams();

    params.set('category', String(category));

    if (selectedInstructorUuid) {
        params.set('instructor', selectedInstructorUuid);
    }

    if (selectedExtraUuids.length) {
        params.set('extras', selectedExtraUuids.join(','));
    }

    if (selectedVariantUuid) {
        params.set('variant', selectedVariantUuid);
    }

    const qs = params.toString();
    return appendQueryString(searchRoutes.course.format({ courseUuid }), qs);
};

export const CheckoutHeader = (props: CheckoutHeaderProps) => {
    const href = buildBackHref(props);

    return (
        <div className="flex items-start gap-3">
            <Button
                variant="ghost"
                size="circle"
                className="shrink-0"
                aria-label="Wróć"
                asChild
            >
                <Link href={href}>
                    <ArrowLeft className="size-5 shrink-0" aria-hidden="true" />
                </Link>
            </Button>

            <div>
                <h1 className="text-xl font-bold">Potwierdzenie zapisu</h1>
                <p className="text-muted-foreground text-sm">
                    Ostatni krok przed zapisem
                </p>
            </div>
        </div>
    );
};
