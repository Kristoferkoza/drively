import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';

import type { DriverZonePost } from '../../lib/schemas';
import { DriverZoneMaterialProgressActions } from '../DriverZoneMaterialProgressActions';

interface DriverZonePostCardActionsProps {
    post: DriverZonePost;
    detailsHref: string;
}

export const DriverZonePostCardActions = ({
    post,
    detailsHref,
}: DriverZonePostCardActionsProps) => (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap [&_form]:w-full sm:[&_form]:w-auto">
        <Button
            asChild
            variant="outline"
            size="sm"
            icon={ArrowRight}
            iconPosition="end"
            className="w-full sm:w-auto"
        >
            <Link href={detailsHref}>Czytaj więcej</Link>
        </Button>

        <DriverZoneMaterialProgressActions
            post={post}
            detailsHref={detailsHref}
        />
    </div>
);
