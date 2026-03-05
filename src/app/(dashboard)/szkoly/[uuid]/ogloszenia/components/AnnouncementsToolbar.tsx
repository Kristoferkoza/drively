import Link from 'next/link';

import { ArrowLeft, Plus } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export const AnnouncementsToolbar = ({
    schoolUuid,
    totalCount,
    pinnedCount,
    canManageAnnouncements,
    onCreate,
}: {
    schoolUuid: string;
    totalCount: number;
    pinnedCount: number;
    canManageAnnouncements: boolean;
    onCreate(): void;
}) => {
    return (
        <div className="flex items-start justify-between gap-3">
            <div className="space-y-2">
                <Link
                    href={`/szkoly/${schoolUuid}`}
                    className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm transition-colors"
                >
                    <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
                    Wróć do dashboardu
                </Link>

                <div className="flex items-center gap-2">
                    <Badge>{totalCount} ogłoszeń</Badge>
                    {pinnedCount > 0 && (
                        <Badge variant="secondary">
                            {pinnedCount} przypięte
                        </Badge>
                    )}
                </div>
            </div>

            {canManageAnnouncements && (
                <Button size="sm" onClick={onCreate}>
                    <Plus className="size-4 shrink-0" aria-hidden="true" />
                    Nowe
                </Button>
            )}
        </div>
    );
};
