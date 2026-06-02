import Link from 'next/link';

import { ExternalLink } from 'lucide-react';

import { Button } from '@/components/ui/button';

export const SchoolProfileActions = ({
    schoolUuid,
}: {
    schoolUuid: string;
}) => (
    <div className="flex flex-col gap-2 sm:flex-row">
        <Button asChild variant="outline" size="xs">
            <Link href={`/wyszukiwarka/szkoly/${schoolUuid}`}>
                Profil publiczny
                <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
            </Link>
        </Button>
        <Button asChild variant="outline" size="xs">
            <Link href={`/szkoly/${schoolUuid}/ustawienia`}>Edytuj dane</Link>
        </Button>
    </div>
);
