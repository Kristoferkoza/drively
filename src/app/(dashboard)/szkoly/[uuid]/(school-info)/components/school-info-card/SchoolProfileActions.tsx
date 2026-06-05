import Link from 'next/link';

import { ExternalLink } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { schoolRoutes, searchRoutes } from '@/lib/routes';

export const SchoolProfileActions = ({
    schoolUuid,
}: {
    schoolUuid: string;
}) => (
    <div className="flex flex-col gap-2 sm:flex-row">
        <Button asChild variant="outline" size="xs">
            <Link href={searchRoutes.school.format({ schoolUuid })}>
                Profil publiczny
                <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
            </Link>
        </Button>
        <Button asChild variant="outline" size="xs">
            <Link href={schoolRoutes.settings.format({ schoolUuid })}>
                Edytuj dane
            </Link>
        </Button>
    </div>
);
